from os import environ

_common = dict(
    app_sequence=['practice'],
    num_demo_participants=3,
    target_p=0.75,          # grant: predicted success probability around .75 (Klinkenberg et al., 2011)
    band=0.10,              # items with |P - target_p| <= band are eligible; random choice among them
    k_student=0.4,          # Elo step size for ability (as in a_daptive)
    k_item=0.1,             # Elo step size for item difficulty (as in a_daptive)
    theta_start=0.0,        # starting ability per topic
    open_subdomains='all',  # or comma-separated topic slugs, e.g. 'linear,quadratic'
    items_file='items.csv',
    show_correct_answer=True,
)

SESSION_CONFIGS = [
    dict(name='adaptive_practice', display_name='Adaptive practice: target P = .75 (grant rule)',
         selection_rule='target', **_common),
    dict(name='adaptive_practice_closest', display_name='Adaptive practice: closest difficulty (a_daptive rule)',
         selection_rule='closest', **_common),
]

SESSION_CONFIG_DEFAULTS = dict(real_world_currency_per_point=1.00, participation_fee=0.00, doc="")

PARTICIPANT_FIELDS = []
SESSION_FIELDS = []

ROOMS = [
    dict(
        name='stats_practice',
        display_name='Statistics practice (prototype)',
        participant_label_file='_rooms/students.txt',
    ),
]

LANGUAGE_CODE = 'en'
REAL_WORLD_CURRENCY_CODE = 'EUR'
USE_POINTS = True

ADMIN_USERNAME = 'admin'
# for security, set the admin password in an environment variable (TiU overrides both on its server)
ADMIN_PASSWORD = environ.get('OTREE_ADMIN_PASSWORD')

DEMO_PAGE_INTRO_HTML = """Adaptive practice prototype (oTree port of a_daptive)."""

SECRET_KEY = 'm4-Mf8vBBdVhMMh8OAeXmr5hAnuZFoUzGaBkG6-LWw4'
