"""Rebuild decks/data/index.json from every deck file in decks/data/. Run: python3 decks/build-index.py

Each entry carries `track`, the Training Directory card it shows on (programs.html, the topics table's key),
and `pptx`, whether decks/pptx/<slug>.pptx exists (built by decks/build-pptx.js) (false unless the copies were built).
A deck can name its card itself with "track" in its JSON; otherwise its course is looked up in TRACKS.

🧪 `practice`: the lesson's Practical (its "layout": "practice" slides), so the track's Practice Lab card lists it.
✅ `kc`: how many Knowledge Check questions it has. The questions and answers are in decks/kc/<slug>.json, kept off the
web (_redirects), and built here into functions/_kc-bank.js, which /api/kc asks and grades from.
🧪 Skills Lab packs (simulators/lab-packs/<pack>.json) are listed in simulators/lab-packs/index.json."""
import json, pathlib, re
here = pathlib.Path(__file__).parent
d = here / 'data'
TRACKS = {
    'foundational': 'STANDARD TRAINING', 'standard': 'STANDARD TRAINING', 'legal va foundational': 'STANDARD TRAINING',
    'lien negotiator': 'LIEN NEGOTIATION', 'lien negotiation': 'LIEN NEGOTIATION',
    'lien verification': 'LIEN VERIFICATION',
    'medsum': 'MEDSUM AND DEMAND', 'medsum and demand': 'MEDSUM AND DEMAND', 'medsum & demand': 'MEDSUM AND DEMAND',
    'case management': 'CM TRAINING', 'cm': 'CM TRAINING',
    'property damage': 'PROPERTY DAMAGE', 'pd claims': 'PROPERTY DAMAGE',
    'health subro': 'HEALTH SUBRO', 'closing specialist': 'SETTLEMENTS CLOSING', 'settlements closing': 'SETTLEMENTS CLOSING',
    'litigation': 'LITIGATION', 'mass tort': 'MASS TORT', 'business law': 'BUSINESS LAW', 'estate planning': 'ESTATE PLANNING',
    'family law': 'FAMILY LAW', 'immigration law': 'IMMIGRATION LAW', 'intellectual property law': 'INTELLECTUAL PROPERTY LAW',
    'lemon law': 'LEMON LAW', 'real estate law': 'REAL ESTATE LAW', 'ea / pa': 'EA  PA TRAINING-OUTSOURCED MANP', 'ea pa': 'EA  PA TRAINING-OUTSOURCED MANP',
    'agentic ai': 'AGENTIC AI', 'va foundations': 'VA FOUNDATIONS', 'va foundational': 'VA FOUNDATIONS',
    'executive assistant': 'EA  PA TRAINING-OUTSOURCED MANP', 'communication mastery': 'FREE UPSKILL PROGRAMS',
    'client matching': 'CLIENT INTERVIEW PREP', 'intellectual property': 'INTELLECTUAL PROPERTY LAW', 'immigration': 'IMMIGRATION LAW',
    # MyChart, YoCierge and Clearpath (software tools a VA uses) are free upskill lessons
    'other': 'FREE UPSKILL PROGRAMS',
    'real estate': 'REAL ESTATE LAW', 'medsum & demand': 'MEDSUM AND DEMAND', 'ea/pa': 'EA  PA TRAINING-OUTSOURCED MANP', 'client interview prep': 'CLIENT INTERVIEW PREP',
}
# 🆓 Whole Suites that are free: every lesson in them is free (open to every signed-in subscriber). Keep in step with
# functions/_paywall.js FREE_TRACKS and programs.html FREE_TRACKS.
FREE_TRACKS = ['VA FOUNDATIONS', 'FREE UPSKILL PROGRAMS']
# 📚 The teaching order inside a Suite: by title (Part 2 before Part 10), except these, whose titles don't sort the way they are taught.
TEACH = [
    # the Legal VA Foundational Suite: one story, from the first night to the courthouse
    ['keyboard-shortcuts', 'virtual-assistant-essentials',
     'day-1-crossword-puzzle-legal-terms', 'personal-injury-workflow',
     'the-receptionist-role', 'personal-injury-workflow-and-reception-training',
     'personal-injury-workflow-and-reception-training-pi-focused', 'the-intake-specialist-role',
     'the-claims-specialist-role', 'claims-specialist-training',
     'medical-records-specialist', 'medical-records-specialist-training',
     'documents-and-spreadsheets', 'day-3-courtroom-clues-what-am-i'],
    # the Mass Tort Suite: one story, six boxes
    ['mass-tort-hernia-mesh-c-r-bard', 'mass-tort-case-digest-3m', 'mass-tort-camp-lejeune',
     'mass-tort-philips-recalled-cpap-bi-level-pap-and-mechanical-ventilator', 'mass-tort-zantac-ranitidine', 'mass-tort-training-day-5'],
    # the Litigation Suite: one story, one lawsuit
    ['day-1-litigation-overview', 'day-3-drafting-pleadings', 'day-8-calendaring-cmp-and-cmc'],
    # the Lien Negotiator Suite: one story, two clients who want to be paid
    ['lien-negotiator-role-part-1', 'lien-negotiator-role-part-2', 'lien-negotiator-role-part-3'],
    # the Lien Verification Suite: one story, one client and her piano
    ['lien-balance-verification-day-1', 'medical-lien-balance-verification-day-2', 'lien-balance-verification-day-3'],
    # the Case Management Suite: one story, three clients
    ['case-management-training-day-%d' % n for n in range(1, 6)],
    ['health-insurance-subrogation-day-%d' % n for n in range(1, 6)],
    ['day-1-medical-summary-training', 'day-1-1-common-body-parts-injured-in-an-mva', 'day-1-2-common-medical-terminologies',
     'medsum-and-demand-day-3-bills-itemization', 'medsum-and-demand-day-3-demand-overview', 'medsum-and-demand-day-4-demand-overview', 'demand-training-day-5'],
    ['lemon-law-01-basics', 'lemon-law-02-intake', 'lemon-law-03-repair-orders', 'lemon-law-04-ro-timeline', 'lemon-law-05-demand-to-buyback'],
]
taught = {slug: i for group in TEACH for i, slug in enumerate(group)}
natural = lambda s: [(0, int(x), '') if x.isdigit() else (1, 0, x) for x in re.findall(r'\d+|\D+', s.lower())]
out = []
for f in sorted(d.glob('*.json')):
    if f.name == 'index.json':
        continue
    j = json.loads(f.read_text(encoding='utf-8'))
    course = j.get('course', 'Other')
    e = {'slug': f.stem, 'title': j['title'], 'course': course, 'slides': len(j['slides']),
         'track': j.get('track') or TRACKS.get(course.strip().lower(), ''),
         'pptx': (here / 'pptx' / (f.stem + '.pptx')).exists()}
    pr = [x for x in j['slides'] if x.get('layout') == 'practice' and isinstance(x.get('practice'), dict)]
    if pr:
        e['practice'] = [{k: v for k, v in {'title': x['practice'].get('title') or x.get('title'), 'tool': x['practice'].get('tool'),
                          'pack': x['practice'].get('pack'), 'program': x['practice'].get('program'), 'href': x['practice'].get('href'),
                          'note': x['practice'].get('note')}.items() if v} for x in pr]
    kcf = here / 'kc' / (f.stem + '.json')
    if kcf.exists():
        e['kc'] = len(json.loads(kcf.read_text(encoding='utf-8')).get('questions', []))
    if j.get('free') or e['track'] in FREE_TRACKS:
        e['free'] = True   # the free tier: open to every signed-in subscriber (functions/_paywall.js FREE_LESSONS)
    out.append(e)
suites = {}
for e in out:
    suites.setdefault(e['track'], []).append(e)
for group in suites.values():
    group.sort(key=lambda e: (taught.get(e['slug'], 999), natural(e['title'])))
    for i, e in enumerate(group):
        e['order'] = i + 1
# The server's copy of which track each lesson belongs to: functions/_middleware.js lets a subscriber read a lesson
# (decks/data/<slug>.json, decks/pptx/<slug>.pptx) only once that track is unlocked for them (paid and approved).
(here.parent / 'functions' / '_deck-tracks.js').write_text(
    '// Generated by decks/build-index.py: which track each lesson is on. Do not edit by hand.\n'
    'export const DECK_TRACKS = ' + json.dumps({o['slug']: o['track'] for o in out}, indent=1, ensure_ascii=False) + ';\n'
    '// Every lesson in the order it is taught, Suite by Suite (functions/api/my-path.js: what comes next).\n'
    'export const DECK_ORDER = ' + json.dumps([e['slug'] for group in suites.values() for e in group], indent=1) + ';\n'
    '// The free tier: lessons every signed-in subscriber may open (a deck with "free": true).\n'
    'export const DECK_FREE = ' + json.dumps([o['slug'] for o in out if o.get('free')]) + ';\n', encoding='utf-8')
# ✅ The Knowledge Check bank: every decks/kc/<slug>.json, for /api/kc (functions/api/kc.js). Answers stay server-side.
bank = {}
for f in sorted((here / 'kc').glob('*.json')):
    k = json.loads(f.read_text(encoding='utf-8'))
    deck = next((o for o in out if o['slug'] == f.stem), None)
    bank[f.stem] = {'title': (deck or {}).get('title', k.get('title', f.stem)), 'pass': k.get('pass', 80), 'questions': k['questions']}
(here.parent / 'functions' / '_kc-bank.js').write_text(
    '// Generated by decks/build-index.py from decks/kc/*.json: every lesson\'s Knowledge Check, with its answers.\n'
    '// Server-side only (functions/ is never served). Do not edit by hand.\n'
    'export const KC_BANK = ' + json.dumps(bank, ensure_ascii=False) + ';\n', encoding='utf-8')
# 🧪 the Skills Lab's packs, for its chooser (simulators/lab.html with no ?pack=)
packs, pack_lesson = [], {}
for f in sorted((here.parent / 'simulators' / 'lab-packs').glob('*.json')):
    if f.name == 'index.json':
        continue
    pk = json.loads(f.read_text(encoding='utf-8'))
    packs.append({'pack': f.stem, 'title': pk['title'], 'skill': pk.get('skill', ''), 'tasks': len(pk.get('tasks', [])), 'minutes': pk.get('minutes')})
    pack_lesson[f.stem] = pk.get('lesson', '')
(here.parent / 'simulators' / 'lab-packs' / 'index.json').write_text(json.dumps(packs, indent=1, ensure_ascii=False) + '\n', encoding='utf-8')
# (a pack opens with its lesson: functions/_middleware.js)
with (here.parent / 'functions' / '_deck-tracks.js').open('a', encoding='utf-8') as fh:
    fh.write('// The lesson each Skills Lab pack belongs to: the pack is locked while its lesson is.\n'
             'export const PACK_LESSONS = ' + json.dumps(pack_lesson, indent=1) + ';\n')
(d / 'index.json').write_text(json.dumps(out, indent=1, ensure_ascii=False) + '\n', encoding='utf-8')
print(len(out), 'decks;', len(bank), 'knowledge checks;', len(packs), 'lab packs;', sum(1 for o in out if not o['track']), 'with no track card')
