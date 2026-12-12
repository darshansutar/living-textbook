"""ITI episode runner: stages with strict approval gates (RULES.md).

    python iti_episode.py init <project> <ep>
    python iti_episode.py status <project> <ep>
    python iti_episode.py approve <gate> <project> <ep>        gates: reality script director panels clips package
    python iti_episode.py script <project> <ep> [--run]         write (and optionally run) the Codex narration prompt
    python iti_episode.py director <project> <ep> [--run]       write (and optionally run) the Codex director prompt
    python iti_episode.py panel <project> <ep> <shot_id> [--run] ONE panel; refuses while another has no verdict
    python iti_episode.py verdict <project> <ep> <shot_id> ok|redo "note"
    python iti_episode.py job <project> <ep> <clip> <job_id> "note"     record a paid EN2 job (needs gate panels)
    python iti_episode.py override <project> <ep> <stage> "what"        rule 0: record a departure the USER approved in chat

State lives in <project>/episode_state_<ep>.json. Without --run the prompt is only written, so nothing is
generated. Building this tool does not authorise a production run.
"""
import argparse, json, re, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
RULES = HERE.parent / 'RULES.md'
ROOT = HERE.parents[1]
GATES = ['reality', 'script', 'director', 'panels', 'clips', 'package']
NEEDS = {'script': ['reality'], 'director': ['script'], 'panels': ['director'], 'clips': ['panels'], 'package': ['clips']}
MAX_REDO = 1


def sf(project, ep):
    return Path(project).resolve() / f'episode_state_{ep}.json'


def load(project, ep):
    f = sf(project, ep)
    if not f.exists():
        sys.exit(f'no state, run: init {project} {ep}')
    return json.load(open(f, encoding='utf-8'))


def save(project, ep, st):
    sf(project, ep).write_text(json.dumps(st, indent=1), encoding='utf-8')


def need(st, *gates):
    for g in gates:
        if not st['gates'].get(g):
            sys.exit(f"GATE CLOSED: '{g}' is not approved yet. Approve it first: approve {g} <project> {st['episode']}")


def section(letter):
    t = RULES.read_text(encoding='utf-8')
    m = re.search(rf'^## {letter}\..*?(?=^## |\Z)', t, re.S | re.M)
    return m.group(0) if m else ''


def run_codex(project, prompt_rel, name, refs=()):
    cmd = [sys.executable, str(ROOT / 'pipeline' / 'codex_run.py'), '--project', str(Path(project).resolve()), '--prompt', prompt_rel, '--name', name]
    for r in refs:
        cmd += ['--ref', r]
    print('running:', ' '.join(cmd))
    return subprocess.run(cmd).returncode


def narration_line(P, plan, lid):
    f = plan.get('narration')
    if not f or not (P / f).exists():
        return ''
    key = lid.replace('_', '.')
    for ln in open(P / f, encoding='utf-8'):
        if ln.startswith(key + ':'):
            return re.sub(r'\s*\{[A-Za-z]+\}\s*$', '', ln.split(':', 1)[1].strip())
    return ''


def cmd_init(a):
    f = sf(a.project, a.ep)
    if f.exists():
        sys.exit('state already exists')
    save(a.project, a.ep, {'episode': a.ep, 'open_questions': [], 'gates': {g: False for g in GATES}, 'panels': {}, 'jobs': {}})
    print('created', f, '\nFill open_questions with unresolved facts (e.g. fire number). The script gate needs them empty.')


def cmd_status(a):
    st = load(a.project, a.ep)
    print('gates:', {g: ('open' if v else 'CLOSED') for g, v in st['gates'].items()})
    print('open_questions:', st['open_questions'] or 'none')
    print('overrides (user-approved departures from the automation):', st.get('overrides') or 'none, fully following the automation')
    for k, v in st['panels'].items():
        print(' panel', k, v['status'], v.get('note', ''))
    for k, v in st['jobs'].items():
        print(' job', k, v['job_id'], v.get('verdict', 'no user verdict yet'), v.get('note', ''))


def cmd_approve(a):
    st = load(a.project, a.ep)
    if a.gate not in GATES:
        sys.exit(f'gate must be one of {GATES}')
    need(st, *NEEDS.get(a.gate, []))
    if a.gate == 'script' and st['open_questions']:
        sys.exit(f"open questions remain: {st['open_questions']}")
    if a.gate == 'panels':
        pend = [k for k, v in st['panels'].items() if v['status'] != 'ok']
        if pend or not st['panels']:
            sys.exit(f'panels without an ok verdict: {pend or "no panels recorded"}')
    st['gates'][a.gate] = True
    save(a.project, a.ep, st)
    print('approved', a.gate, '(only run this when the USER approved it)')


def cmd_script(a):
    st = load(a.project, a.ep)
    need(st, 'reality')
    if st['open_questions']:
        sys.exit(f"open questions remain: {st['open_questions']}")
    P = Path(a.project).resolve()
    ex = ROOT / 'projects' / 'iti-fitter-m1-safety' / 'narration_e1_locked.md'
    src = st.get('source')
    plan_txt = '(no source recorded in episode_state: add "source": {"file","start","end"})'
    if src:
        plan_txt = ''.join((P / src['file']).read_text(encoding='utf-8').splitlines(True)[src['start'] - 1:src['end']])
    decs = '\n'.join('- ' + d for d in st.get('decisions', [])) or '- none'
    txt = f"""# Narration for ITI episode {a.ep}

You write the narration. Follow the style rules below exactly. Use first names only; Raghu is the instructor.
Characters never speak: this is narrator text. Facts only from reality_{a.ep}.json and the episode plan below.
Output one file narration_{a.ep}_draft.md in the same format as the example: `eN.sK.lN: text {{tag}}`.
Number lines per scene from the plan: scene 1 lines are eN.s1.l..., scene 2 eN.s2.l..., and so on. Use the letter suffix (l1b, l1c) for extra lines of the same idea.

Read first: reality_{a.ep}.json in this project.

## User decisions (they override the plan text)
{decs}

## Episode plan (team script, keep every fact; rewrite only into the style below)
{plan_txt}

## Rules
{section('B')}
{section('A')}

## Example (Ep1 locked narration)
{ex.read_text(encoding='utf-8') if ex.exists() else '(example file not found)'}
"""
    (P / 'prompts').mkdir(exist_ok=True)
    rel = f'prompts/codex-narration-{a.ep}.md'
    (P / rel).write_text(txt, encoding='utf-8')
    print('wrote', rel)
    if a.run:
        sys.exit(run_codex(a.project, rel, f'narration-{a.ep}'))


def cmd_director(a):
    st = load(a.project, a.ep)
    need(st, 'script')
    P = Path(a.project).resolve()
    txt = f"""# Director plan for ITI episode {a.ep}

You are the director. Plan each scene like a film using the rules below, from the approved narration.
Write shot_plan.json for episode {a.ep} using the template in `iti automation/templates/shot_plan.template.json`.
Every shot has size (establishing|medium|medium_close|close), angle (eye|low|high|ots), subject, purpose, line,
camera, action (a caption of at most 64 characters), start, end. Every scene has an axis and key_objects.

{section('C')}
{section('D')}
"""
    rel = f'prompts/codex-director-{a.ep}.md'
    (P / 'prompts').mkdir(exist_ok=True)
    (P / rel).write_text(txt, encoding='utf-8')
    print('wrote', rel, '- then run lint_shotplan.py on shot_plan.json')
    if a.run:
        sys.exit(run_codex(a.project, rel, f'director-{a.ep}'))


def cast_key(cast, w):
    for k in cast:
        if k.lower() == w.lower() or k.lower().startswith(w.lower()) or w.lower().startswith(k.lower()):
            return k
    return w.capitalize()

def panel_dir(shot_id, plan=None):
    """Panels live in visuals/panels/<episode>/ : E3_* -> e3, S1A/S1B/BA/BB -> e1, S101/S102/S8xx/S9xx -> e2."""
    import re as _re
    if plan and plan.get('panel_dir_per_episode'): return plan['episode']
    if shot_id.startswith('E3_'): return 'e3'
    if _re.match(r'(S1A|S1B|BA|BB)_', shot_id): return 'e1'
    return 'e2'


def cmd_panel(a):
    st = load(a.project, a.ep)
    need(st, 'director')
    P = Path(a.project).resolve()
    waiting = [k for k, v in st['panels'].items() if v['status'] == 'generated' and k != a.shot]
    if waiting:
        sys.exit(f'ONE PANEL AT A TIME: {waiting} has no verdict yet. Inspect it and run verdict first.')
    cur = st['panels'].get(a.shot)
    if cur and cur['status'] == 'ok':
        sys.exit('panel already ok')
    if cur and cur.get('redos', 0) > MAX_REDO:
        sys.exit('one repair already used for this panel: stop and ask the user')
    plan = json.load(open(P / a.plan, encoding='utf-8'))
    shot, scene = None, None
    for sc in plan['scenes']:
        for cl in sc['clips']:
            for s in cl['shots']:
                if s['id'] == a.shot:
                    shot, scene = s, sc
    if not shot:
        sys.exit('shot not in ' + a.plan)
    sizes = {'establishing': 'establishing wide shot', 'medium': 'medium shot', 'medium_close': 'medium close-up', 'close': 'close-up'}
    style = plan.get('style_refs', [])
    # Science-LT format: style + cast + ONE scene master + props sheet only. Earlier panels are references only for a repair (shot.repair_from).
    refs = style + [r for r in shot.get('refs', []) if r not in style and (not r.startswith('visuals/panels/') or r == shot.get('repair_from'))]
    cast = plan.get('cast', {})
    who = [Path(r).stem[5:] for r in refs if Path(r).name.startswith('char_')]
    ALIAS = plan.get('aliases', {})
    who = [ALIAS.get(w, w) for w in who]
    names = shot.get('people') if 'people' in shot else [cast_key(cast, w) for w in who]
    if shot.get('people_mode') == 'hands':
        people = f"People: only the bare hands of {shot.get('hands_of', 'a trainee')} enter the frame, cropped at the wrists by the frame edge; no arms, sleeves, face or body."
    elif not names:
        people = 'People: zero people in this picture.'
    else:
        desc = '; '.join(f"{n} ({cast.get(n, '')})" if cast.get(n) else n for n in names)
        people = (f"People: exactly {len(names)} {'person' if len(names) == 1 else 'people'}: {desc}. "
                  "Each is silent with relaxed closed lips, doing a silent action; nobody faces another person in a conversation pose."
                  + (' Keep a clear gap between their bodies.' if len(names) > 1 else ''))
    def role(r):
        n = Path(r).name
        if r in style: return 'style'
        if n.startswith('char_'): return 'identity of ' + (names[who.index(ALIAS.get(Path(r).stem[5:], Path(r).stem[5:]))] if names and ALIAS.get(Path(r).stem[5:], Path(r).stem[5:]) in who and who.index(ALIAS.get(Path(r).stem[5:], Path(r).stem[5:])) < len(names) else 'one person')
        if n.startswith('env_'): return 'the scene master: same place, objects, wall, floor and light (add nothing that is not in it)'
        if n.startswith('props_'): return 'the props'
        if r.startswith('visuals/panels/'): return 'the panel to repair, keep what is correct'
        return 'reference'
    reflist = '; '.join(f"{i + 1} {role(r)}" for i, r in enumerate(refs))
    cab = {'intact': 'The black machine cable is intact everywhere it is visible.',
           'cut': 'The black floor cable has a clear break with cracked rubber and bare copper at two separated ends, just right of the plinth, as in the props sheet.',
           'not visible': ''}.get(shot.get('cable'), '')
    # Science LT formula (sci7-ch10-plants/prompts/build_panel_requests.py): header + description + People + first moment + closing sentences.
    # No scene axis, no compass text, no extra rule blocks. must_show is used ONLY for a repair (exact edit).
    first = shot.get('action_full', shot['action']).rstrip('.')
    desc_line = shot.get('description') or f"{sizes[shot['size']].capitalize()} of {shot['subject']}"
    rep = (' ' + ' '.join(shot.get('must_show', []))) if shot.get('repair_from') else ''
    head = (f"You are the storyboard-picture step of the Living Textbook workflow ({plan.get('module_label', 'ITI Fitter Module 1')}), following the Starling image-pack-generator skill. "
            "Use your native image generation tool. Codex generates only: do not approve output, do not edit other files, do not operate desktop applications.\n\n"
            "Every picture: FULL COLOUR, the same painterly illustration style as the attached colour assets (style reference = rendering style only, never draw its people); "
            "1536x1024 landscape, edge to edge; NO text, letters, digits, labels, captions, borders, arrows or motion marks anywhere; "
            f"characters exactly match their character sheets (face, hair, clothes, proportions); environment exactly matches its clean scene master "
            f"(same place, geometry, light from {plan.get('light', 'the upper left')}); objects keep the same size and design from picture to picture; "
            "nothing floats - everything rests on a surface or is firmly held.\n\n")
    txt = (head + f"Save the result at exactly visuals/panels/{panel_dir(shot['id'], plan)}/{shot['id']}.png (PNG). Attached images, in order: {reflist}.\n\n"
           + f"{desc_line.rstrip('.')}. " + (cab + ' ' if cab else '') + people + f" Draw the first moment of this action: {first}.{rep} "
           "Keep every important subject inside the middle horizontal band of the picture (the top and bottom fifth may be cropped). "
           "Physically plausible scale, contact and support; hands grip objects firmly; objects keep their real size.")
    (P / 'prompts').mkdir(exist_ok=True)
    rel = f"prompts/panel_{shot['id']}.md"
    (P / rel).write_text(txt, encoding='utf-8')
    print('wrote', rel)
    st['panels'].setdefault(a.shot, {'redos': 0, 'status': 'pending'})
    if a.run:
        rc = run_codex(a.project, rel, f"panel_{shot['id']}", refs)
        st['panels'][a.shot]['status'] = 'generated'
        if cur and cur.get('status') == 'redo':
            st['panels'][a.shot]['redos'] = cur.get('redos', 0) + 1
        save(a.project, a.ep, st)
        print('STOP: inspect visuals/panels/%s/%s.png, then run verdict. Do not start another panel.' % (panel_dir(shot['id'], plan), shot['id']))
        sys.exit(rc)
    save(a.project, a.ep, st)


SPATIAL = ['scale_proportion', 'perspective_depth', 'separation_clearance', 'support_contact',
           'orientation_construction', 'occlusion_order', 'spatial_continuity']


def cmd_verdict(a):
    if a.checks == 'all':
        a.checks = ','.join(SPATIAL)
    st = load(a.project, a.ep)
    if a.shot not in st['panels']:
        sys.exit('no such panel in state')
    if a.verdict == 'ok':
        left = [c for c in SPATIAL if c not in (a.checks or '').split(',')]
        if left:
            sys.exit('spatial-fidelity checks not recorded as pass: ' + ', '.join(left) + '. Inspect the picture against each, then run with --checks all.')
    st['panels'][a.shot].update({'status': a.verdict, 'note': a.note, 'spatial': 'pass' if a.verdict == 'ok' else 'fail'})
    save(a.project, a.ep, st)
    print(a.shot, a.verdict)


def cmd_override(a):
    """Rule 0: record a user-approved departure from the automation. Run only after the user says so in chat."""
    st = load(a.project, a.ep)
    st.setdefault('overrides', []).append({'stage': a.stage, 'what': a.what})
    save(a.project, a.ep, st)
    print('recorded override for', a.stage, ':', a.what)


def cmd_job(a):
    st = load(a.project, a.ep)
    need(st, 'panels')
    if a.clip in st['jobs'] and not a.force:
        sys.exit(f"clip {a.clip} already has job {st['jobs'][a.clip]['job_id']}: submit each clip once (rule 25). Use --force only for the one allowed repair.")
    st['jobs'][a.clip] = {'job_id': a.job_id, 'note': a.note}
    save(a.project, a.ep, st)
    print('recorded', a.clip, a.job_id)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest='cmd', required=True)

    def add(name, f, *args, run=False):
        p = sp.add_parser(name)
        for x in args:
            p.add_argument(x)
        if run:
            p.add_argument('--run', action='store_true')
        p.set_defaults(f=f)
        return p
    add('init', cmd_init, 'project', 'ep')
    add('status', cmd_status, 'project', 'ep')
    add('approve', cmd_approve, 'gate', 'project', 'ep')
    add('script', cmd_script, 'project', 'ep', run=True)
    add('director', cmd_director, 'project', 'ep', run=True)
    pp = add('panel', cmd_panel, 'project', 'ep', 'shot', run=True)
    pp.add_argument('--plan', default='shot_plan.json')
    vp = add('verdict', cmd_verdict, 'project', 'ep', 'shot', 'verdict', 'note')
    vp.add_argument('--checks', default='')
    add('override', cmd_override, 'project', 'ep', 'stage', 'what')
    j = add('job', cmd_job, 'project', 'ep', 'clip', 'job_id', 'note')
    j.add_argument('--force', action='store_true')
    a = ap.parse_args()
    if a.cmd == 'verdict' and a.verdict not in ('ok', 'redo'):
        sys.exit('verdict must be ok or redo')
    a.f(a)
