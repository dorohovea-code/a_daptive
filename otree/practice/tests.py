"""
Bot test: every bot consents, reads the intro, practises, and fills in the questionnaire.

The practice itself is simulated once for the whole group in call_live_method():
students with a true ability answer items interleaved (student 1, 2, ..., n, then 1, 2, ...),
each answer correct with probability logistic(true_theta - true_b), where true_b is the
starting difficulty from items.csv. Run:

    otree test adaptive_practice 30 --export __temp_bots_check
    python tools/verify_log.py __temp_bots_check/practice_custom.csv
"""
import random

from otree.api import Bot, Submission, expect

from . import (Consent, Intro, ItemState, Practice, Questionnaire, parse_answer_spec,
               rasch_probability)

ITEMS_PER_STUDENT = 20


class PlayerBot(Bot):
    def play_round(self):
        yield Consent, dict(consent=True)
        yield Intro
        yield Submission(Practice, check_html=False)
        yield Questionnaire, dict(q_showed_what_to_work_on=4, q_comment='bot')


def _answer_for(spec, correct, rng):
    if correct:
        return str(spec['answer'])
    if spec['type'] == 'mcq':
        return rng.choice([o for o in spec['options'] if o != spec['answer']])
    if spec['type'] == 'numeric':
        return str(spec['answer'] + 1 + spec.get('tolerance', 0))
    return spec['answer'] + '_wrong'


def call_live_method(method, group, **kwargs):
    rng = random.Random(2026)
    players = group.get_players()
    items = {i.item_key: i for i in ItemState.filter(subsession=group.subsession)}
    true_b = {k: i.difficulty_start for k, i in items.items()}
    true_theta = {p.id_in_group: rng.gauss(0, 1) for p in players}
    topics = sorted({i.subdomain for i in items.values() if i.active})

    def send(p, data):
        return Practice.live_method(p, data)[p.id_in_group]

    # wrong item key is rejected, nothing is logged
    p0 = players[0]
    r = send(p0, dict(type='answer', item_key='nonexistent', answer='1'))
    expect(r['type'], 'error')
    r = send(p0, dict(type='load'))
    expect(r['type'], 'state')

    answered = {p.id_in_group: 0 for p in players}
    for step in range(ITEMS_PER_STUDENT):
        for p in players:
            for shift in range(len(topics)):  # rotate topics; skip exhausted ones
                topic = topics[(step + p.id_in_group + shift) % len(topics)]
                r = send(p, dict(type='next', subdomain=topic))
                if r['type'] == 'item':
                    break
            else:
                continue
            key = r['item']['item_key']
            expect('answer' not in r['item']['spec'], True)  # the answer never reaches the browser
            # reloading the page returns the same open item (no skipping)
            again = send(p, dict(type='next', subdomain=topic))
            expect(again['item']['item_key'], key)
            spec = parse_answer_spec(items[key].answer_spec)
            correct = rng.random() < rasch_probability(true_theta[p.id_in_group], true_b[key])
            fb = send(p, dict(type='answer', item_key=key, answer=_answer_for(spec, correct, rng)))
            expect(fb['type'], 'feedback')
            expect(fb['correct'], correct)
            answered[p.id_in_group] += 1

    for p in players:
        expect(p.n_answered, answered[p.id_in_group])
