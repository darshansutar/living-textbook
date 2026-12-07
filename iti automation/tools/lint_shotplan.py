"""Lint a director shot plan (rules 9-18). Usage: python lint_shotplan.py shot_plan.json

shot_plan.json: {"episode": "e2", "scenes": [{"id", "axis", "beat": bool, "key_objects": [], "clips": [
   {"id", "shots": [{"id","size","angle","subject","purpose","line","camera","action","start","end","shows":[]}]}]}]}
"""
import json, sys

SIZES = {'establishing', 'medium', 'medium_close', 'close'}
ANGLES = {'eye', 'low', 'high', 'ots'}
REQ = ['id', 'size', 'angle', 'subject', 'purpose', 'line', 'camera', 'action', 'start', 'end']


def lint(plan):
    E, W = [], []
    for sc in plan.get('scenes', []):
        sid = sc.get('id', '?')
        if not sc.get('axis'):
            E.append(f'{sid}: missing axis (rule 14)')
        flat = []
        for cl in sc.get('clips', []):
            shots = cl.get('shots', [])
            cid = cl.get('id', '?')
            if not 2 <= len(shots) <= 3:
                E.append(f'{sid}/{cid}: {len(shots)} shots, need 2 or 3 chosen from the narration, never 1 (rule 9a)')
            elif shots and shots[-1].get('end', 0) > 10.5 and len(shots) < 3:
                W.append(f'{sid}/{cid}: a clip over 10 s usually wants 3 shots')
            prev_end = 0.0
            for i, s in enumerate(shots):
                where = f"{sid}/{cid}/{s.get('id', i)}"
                miss = [k for k in REQ if s.get(k) in (None, '')]
                if miss:
                    E.append(f'{where}: missing {miss}')
                    continue
                if s['size'] not in SIZES:
                    E.append(f"{where}: size '{s['size']}' not in {sorted(SIZES)}")
                if s['angle'] not in ANGLES:
                    E.append(f"{where}: angle '{s['angle']}' not in {sorted(ANGLES)}")
                if abs(s['start'] - prev_end) > 0.01:
                    E.append(f'{where}: start {s["start"]} does not follow previous end {prev_end}')
                if s['end'] <= s['start']:
                    E.append(f'{where}: end must be after start')
                if s['end'] > 15.0:
                    E.append(f'{where}: ends at {s["end"]} s, a clip is at most 15 s')
                if len(s['action']) > 64:
                    W.append(f'{where}: caption action is {len(s["action"])} characters, shorten it so it fits the board')
                prev_end = s['end']
                flat.append(s)
        if not flat:
            E.append(f'{sid}: no shots')
            continue
        est = [i for i, s in enumerate(flat) if s.get('size') == 'establishing']
        if len(est) > 1:
            E.append(f'{sid}: {len(est)} establishing shots, at most one (rule 11)')
        if est and est[0] != 0:
            E.append(f'{sid}: the establishing shot must be the first shot of the scene (rule 11)')
        if all(s.get('size') == 'establishing' for s in flat):
            E.append(f'{sid}: all wide shots (rule 10)')
        if len(flat) >= 3 and len({s.get('size') for s in flat}) < 2:
            E.append(f'{sid}: {len(flat)} shots but only one size, mix sizes (rule 10)')
        for a, b in zip(flat, flat[1:]):
            if a.get('size') == b.get('size') and a.get('angle') == b.get('angle'):
                E.append(f"{sid}: {a.get('id')} and {b.get('id')} repeat size '{a.get('size')}' and angle '{a.get('angle')}' (rule 10)")
        for ko in sc.get('key_objects', []):
            ok = any(s.get('size') in ('close', 'medium_close') and ko in s.get('shows', []) for s in flat)
            if not ok:
                E.append(f"{sid}: key object '{ko}' has no close or medium_close shot that shows it (rule 13)")
        if sc.get('beat'):
            if flat[0].get('size') != 'medium':
                E.append(f'{sid}: a beat opens on a medium shot (rule 17)')
            if not any(s.get('size') in ('close', 'medium_close') for s in flat[1:]):
                E.append(f'{sid}: a beat needs a close-up on what the question is about (rule 17)')
    return E, W


if __name__ == '__main__':
    plan = json.load(open(sys.argv[1], encoding='utf-8'))
    E, W = lint(plan)
    for w in W:
        print('WARN ', w)
    for e in E:
        print('ERROR', e)
    print('FAIL' if E else 'OK')
    sys.exit(1 if E else 0)
