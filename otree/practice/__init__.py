"""
Adaptive practice prototype: an oTree port of a_daptive (Elo on a Rasch 1PL model).

Flow: Consent -> (NoConsent) -> Intro -> Practice (live page, loops over items) -> Questionnaire -> End.
Students enter through an oTree room with pseudonymous participant labels and can
return to the same Practice page as often as they like while the session is open.
"""
import csv
import random
import time
from pathlib import Path

from otree.api import *

from .answer import grade_answer, parse_answer_spec, public_spec
from .elo_rasch import (rasch_probability, select_closest, select_target,
                        update_elo_rasch)

doc = """
Adaptive practice (Elo/Rasch). Port of the a_daptive prototype to oTree.
Session config: selection_rule ('target' or 'closest'), target_p, band,
k_student, k_item, theta_start, open_subdomains ('all' or comma-separated slugs),
items_file, show_correct_answer.
"""


class C(BaseConstants):
    NAME_IN_URL = 'practice'
    PLAYERS_PER_GROUP = None
    NUM_ROUNDS = 1


class Subsession(BaseSubsession):
    pass


class Group(BaseGroup):
    pass


class Player(BasePlayer):
    consent = models.BooleanField(
        label='Do you agree to take part in this practice study?',
        choices=[[True, 'Yes, I agree to take part'], [False, 'No, I do not agree']],
        widget=widgets.RadioSelect,
    )
    current_item_key = models.StringField(initial='')
    current_shown_at = models.FloatField(initial=0)
    n_answered = models.IntegerField(initial=0)
    q_showed_what_to_work_on = models.IntegerField(
        label='The system showed me what I needed to work on.',
        choices=[[1, 'Strongly disagree'], [2, 'Disagree'], [3, 'Neutral'],
                 [4, 'Agree'], [5, 'Strongly agree']],
        widget=widgets.RadioSelectHorizontal,
    )
    q_comment = models.LongStringField(
        label='Anything else you would like to tell us? (optional)', blank=True
    )


# ---------------------------------------------------------------- extra models
class ItemState(ExtraModel):
    """One row per item per session. difficulty is shared by all students."""
    subsession = models.Link(Subsession)
    item_key = models.StringField()
    course = models.StringField()
    subdomain = models.StringField()
    subdomain_title = models.StringField()
    title = models.StringField()
    stem = models.LongStringField()
    answer_spec = models.LongStringField()
    difficulty = models.FloatField()
    difficulty_start = models.FloatField()
    active = models.BooleanField()
    n_responses = models.IntegerField()
    n_correct = models.IntegerField()


class Ability(ExtraModel):
    """Student ability theta per subdomain."""
    player = models.Link(Player)
    subdomain = models.StringField()
    theta = models.FloatField()


class Response(ExtraModel):
    """The response log (one row per answer)."""
    player = models.Link(Player)
    item_key = models.StringField()
    subdomain = models.StringField()
    answer = models.LongStringField()
    correct = models.BooleanField()
    theta_before = models.FloatField()
    theta_after = models.FloatField()
    difficulty_before = models.FloatField()
    difficulty_after = models.FloatField()
    p_correct = models.FloatField()
    selection_rule = models.StringField()
    shown_at = models.FloatField()
    answered_at = models.FloatField()


# ---------------------------------------------------------------- session setup
def creating_session(subsession: Subsession):
    cfg = subsession.session.config
    open_subs = cfg.get('open_subdomains', 'all')
    open_set = None if open_subs == 'all' else {s.strip() for s in open_subs.split(',')}
    path = Path(__file__).parent / cfg.get('items_file', 'items.csv')
    with path.open(encoding='utf8') as f:
        for row in csv.DictReader(f):
            parse_answer_spec(row['answer_spec'])  # fail early on a broken item
            active = row['active'] in ('1', 'True', 'true')
            if open_set is not None and row['subdomain'] not in open_set:
                active = False
            b = float(row['difficulty'])
            ItemState.create(
                subsession=subsession, item_key=row['item_key'], course=row['course'],
                subdomain=row['subdomain'], subdomain_title=row['subdomain_title'],
                title=row['title'], stem=row['stem'], answer_spec=row['answer_spec'],
                difficulty=b, difficulty_start=b, active=active,
                n_responses=0, n_correct=0,
            )


# ---------------------------------------------------------------- helpers
def get_items(player: Player):
    return ItemState.filter(subsession=player.subsession)


def find_item(player: Player, key: str):
    for it in get_items(player):
        if it.item_key == key:
            return it
    return None


def subdomain_list(player: Player):
    seen, out = set(), []
    for it in get_items(player):
        if it.active and it.subdomain not in seen:
            seen.add(it.subdomain)
            out.append(dict(slug=it.subdomain, title=it.subdomain_title, course=it.course))
    return out


def get_ability(player: Player, subdomain: str) -> Ability:
    rows = Ability.filter(player=player, subdomain=subdomain)
    if rows:
        return rows[0]
    return Ability.create(player=player, subdomain=subdomain,
                          theta=float(player.session.config.get('theta_start', 0.0)))


def answered_keys(player: Player):
    return {r.item_key for r in Response.filter(player=player)}


def progress(player: Player):
    responses = Response.filter(player=player)
    out = []
    for s in subdomain_list(player):
        rows = Ability.filter(player=player, subdomain=s['slug'])
        theta = rows[0].theta if rows else None
        mine = [r for r in responses if r.subdomain == s['slug']]
        out.append(dict(
            slug=s['slug'], title=s['title'],
            theta=None if theta is None else round(theta, 2),
            # chance to solve an item of average difficulty (b = 0): easy to read for students
            level_pct=None if theta is None else round(100 * rasch_probability(theta, 0.0)),
            n_answered=len(mine), n_correct=sum(1 for r in mine if r.correct),
        ))
    return out


def item_payload(item: ItemState):
    spec = parse_answer_spec(item.answer_spec)
    return dict(item_key=item.item_key, title=item.title, subdomain=item.subdomain,
                subdomain_title=item.subdomain_title, stem=item.stem, spec=public_spec(spec))


def display_answer(spec: dict) -> str:
    return str(spec['answer'])


# ---------------------------------------------------------------- live method
def live_practice(player: Player, data: dict):
    pid = player.id_in_group
    cfg = player.session.config
    kind = (data or {}).get('type')

    if kind == 'load':
        payload = dict(type='state', progress=progress(player), subdomains=subdomain_list(player))
        if player.current_item_key:
            it = find_item(player, player.current_item_key)
            if it:
                payload['item'] = item_payload(it)
        return {pid: payload}

    if kind == 'next':
        # an unanswered item stays on screen: reloading does not skip it
        if player.current_item_key:
            it = find_item(player, player.current_item_key)
            if it:
                return {pid: dict(type='item', item=item_payload(it))}
        sub = data.get('subdomain')
        done = answered_keys(player)
        candidates = [it for it in get_items(player)
                      if it.active and it.subdomain == sub and it.item_key not in done]
        if not candidates:
            return {pid: dict(type='no_items', subdomain=sub, progress=progress(player))}
        theta = get_ability(player, sub).theta
        rule = cfg.get('selection_rule', 'target')
        if rule == 'closest':
            item = select_closest(theta, candidates)
        else:
            item = select_target(theta, candidates, target_p=cfg.get('target_p', 0.75),
                                 band=cfg.get('band', 0.10), rng=random.Random())
        player.current_item_key = item.item_key
        player.current_shown_at = time.time()
        return {pid: dict(type='item', item=item_payload(item))}

    if kind == 'answer':
        key = data.get('item_key')
        if not player.current_item_key or key != player.current_item_key:
            return {pid: dict(type='error',
                              message='This item is no longer open. Please choose a topic again.')}
        item = find_item(player, key)
        spec = parse_answer_spec(item.answer_spec)
        answer = str(data.get('answer', ''))[:500]
        correct = grade_answer(spec, answer)
        ability = get_ability(player, item.subdomain)
        upd = update_elo_rasch(correct, ability.theta, item.difficulty,
                               k_student=cfg.get('k_student', 0.4), k_item=cfg.get('k_item', 0.1))
        Response.create(
            player=player, item_key=item.item_key, subdomain=item.subdomain, answer=answer,
            correct=correct, theta_before=ability.theta, theta_after=upd['theta_after'],
            difficulty_before=item.difficulty, difficulty_after=upd['difficulty_after'],
            p_correct=upd['p_correct'], selection_rule=cfg.get('selection_rule', 'target'),
            shown_at=player.current_shown_at, answered_at=time.time(),
        )
        ability.theta = upd['theta_after']
        item.difficulty = upd['difficulty_after']
        item.n_responses += 1
        item.n_correct += int(correct)
        player.n_answered += 1
        player.current_item_key = ''
        fb = dict(type='feedback', item_key=key, correct=correct, progress=progress(player))
        if cfg.get('show_correct_answer', True):
            fb['correct_answer'] = display_answer(spec)
        return {pid: fb}

    return {pid: dict(type='error', message=f'Unknown message type: {kind}')}


# ---------------------------------------------------------------- admin report (lecturer view)
def vars_for_admin_report(subsession: Subsession):
    items = ItemState.filter(subsession=subsession)
    players = subsession.get_players()
    abilities = [a for p in players for a in Ability.filter(player=p)]
    subs = []
    for it in items:
        if it.subdomain not in [s['slug'] for s in subs]:
            subs.append(dict(slug=it.subdomain, title=it.subdomain_title))
    sub_rows = []
    for s in subs:
        its = [i for i in items if i.subdomain == s['slug']]
        thetas = [a.theta for a in abilities if a.subdomain == s['slug']]
        n = sum(i.n_responses for i in its)
        k = sum(i.n_correct for i in its)
        sub_rows.append(dict(
            title=s['title'], n_items=len(its), n_active=sum(1 for i in its if i.active),
            n_students=len(thetas),
            mean_theta='–' if not thetas else f'{sum(thetas) / len(thetas):.2f}',
            n_responses=n, pct_correct='–' if not n else f'{100 * k / n:.0f}%',
        ))
    item_rows = [dict(
        key=i.item_key, title=i.title, subdomain=i.subdomain_title, active=i.active,
        b_start=f'{i.difficulty_start:.2f}', b_now=f'{i.difficulty:.2f}',
        n=i.n_responses, pct='–' if not i.n_responses else f'{100 * i.n_correct / i.n_responses:.0f}%',
    ) for i in items]
    n_started = sum(1 for p in players if p.n_answered > 0)
    return dict(sub_rows=sub_rows, item_rows=item_rows, n_started=n_started,
                n_total=sum(p.n_answered for p in players))


# ---------------------------------------------------------------- data export
def custom_export(players):
    """Response log, one row per answer (Data tab -> custom export)."""
    yield ['session_code', 'participant_code', 'participant_label', 'response_id', 'item_key',
           'subdomain', 'answer', 'correct', 'theta_before', 'theta_after', 'difficulty_before',
           'difficulty_after', 'p_correct', 'selection_rule', 'shown_at', 'answered_at']
    for r in Response.filter():
        p = r.player
        yield [p.session.code, p.participant.code, p.participant.label, r.id, r.item_key,
               r.subdomain, r.answer, int(r.correct), r.theta_before, r.theta_after,
               r.difficulty_before, r.difficulty_after, r.p_correct, r.selection_rule,
               r.shown_at, r.answered_at]


# ---------------------------------------------------------------- pages
class Consent(Page):
    form_model = 'player'
    form_fields = ['consent']


class NoConsent(Page):
    @staticmethod
    def is_displayed(player: Player):
        return not player.consent


class Intro(Page):
    @staticmethod
    def is_displayed(player: Player):
        return player.consent


class Practice(Page):
    @staticmethod
    def is_displayed(player: Player):
        return player.consent

    @staticmethod
    def live_method(player: Player, data):
        return live_practice(player, data)

    @staticmethod
    def vars_for_template(player: Player):
        return dict(label=player.participant.label or player.participant.code)


class Questionnaire(Page):
    form_model = 'player'
    form_fields = ['q_showed_what_to_work_on', 'q_comment']

    @staticmethod
    def is_displayed(player: Player):
        return player.consent


class End(Page):
    @staticmethod
    def is_displayed(player: Player):
        return player.consent


page_sequence = [Consent, NoConsent, Intro, Practice, Questionnaire, End]
