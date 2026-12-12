"""Compose one labelled storyboard per clip from shot_plan.json (rule 21).

    python build_boards.py <project> [--plan shot_plan.json] [--types STORY,ENDING]

Needs visuals/panels/<episode>/<shot id>.png for every shot. If episode_state_<ep>.json exists, every panel must have
verdict 'ok'. Boards go to storyboards/<clip>_board_full.png, specs to visuals/boards/<clip>.board.json.
Caption: SHOT n | start-end s | CAMERA | ACTION (storyboard.py draws it).
"""
import argparse, json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SB = ROOT / 'starling' / 'pipeline' / 'storyboard.py'

def panel_dir(shot_id, plan=None):
    """Panels live in visuals/panels/<episode>/ : E3_* -> e3, S1A/S1B/BA/BB -> e1, S101/S102/S8xx/S9xx -> e2."""
    import re as _re
    if plan and plan.get('panel_dir_per_episode'): return plan['episode']
    if shot_id.startswith('E3_'): return 'e3'
    if _re.match(r'(S1A|S1B|BA|BB)_', shot_id): return 'e1'
    return 'e2'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('project')
    ap.add_argument('--plan', default='shot_plan.json')
    ap.add_argument('--types', default='', help='comma list of scene types to build, e.g. STORY,ENDING (only EN2-rendered scenes need panels and boards)')
    a = ap.parse_args()
    P = Path(a.project).resolve()
    plan = json.load(open(P / a.plan, encoding='utf-8'))
    ep = plan.get('episode', '')
    st = {}
    sf = P / f'episode_state_{ep}.json'
    if sf.exists():
        st = json.load(open(sf)).get('panels', {})
    (P / 'visuals' / 'boards').mkdir(parents=True, exist_ok=True)
    (P / 'storyboards').mkdir(exist_ok=True)
    only = {x.strip().upper() for x in a.types.split(',') if x.strip()}
    plan['scenes'] = [sc for sc in plan['scenes'] if not only or sc['type'].upper() in only]
    bad = 0
    for sc in plan['scenes']:
        for cl in sc['clips']:
            for s in cl['shots']:
                img = P / 'visuals' / 'panels' / panel_dir(s['id'], plan) / f"{s['id']}.png"
                if not img.exists():
                    print('MISSING panel', img); bad += 1
                if st and st.get(s['id'], {}).get('status') != 'ok':
                    print('PANEL NOT APPROVED', s['id']); bad += 1
    if bad:
        sys.exit('fix the panels first')
    for sc in plan['scenes']:
        for cl in sc['clips']:
            pre = (ep + '_') if plan.get('panel_dir_per_episode') else ''
            spec = {'out': f"storyboards/{pre}{cl['id']}_board_full.png",
                    'shots': [{'shot': i + 1, 'image': f"visuals/panels/{panel_dir(s['id'], plan)}/{s['id']}.png", 'start': float(s['start']),
                               'end': float(s['end']), 'camera': s['camera'], 'action': s['action']}
                              for i, s in enumerate(cl['shots'])]}
            sp = P / 'visuals' / 'boards' / f"{pre}{cl['id']}.board.json"
            sp.write_text(json.dumps(spec, indent=1))
            compose_full(spec, P)
            print(cl['id'], 'full-frame board', spec['out'])


def compose_full(spec, P):
    """Full-frame board: every panel is shown whole (1024 x 683 for a 1536x1024 panel), never cropped.
    The fixed starling board crops every panel to a 1024x464 window, which cut heads and key objects."""
    sys.path.insert(0, str(SB.parent))
    import storyboard as sbm
    from PIL import Image, ImageDraw
    W, PH, STRIP = 1024, 683, 48
    n = len(spec['shots'])
    board = Image.new('RGB', (W, n * (PH + STRIP)), sbm.IVORY)
    draw = ImageDraw.Draw(board)
    boxes = []
    for shot in spec['shots']:
        top = (shot['shot'] - 1) * (PH + STRIP)
        with Image.open(P / shot['image']) as im:
            im = im.convert('RGB')
            assert abs(im.width / im.height - 1.5) < 0.02, f"{shot['image']} must be 3:2 for a full-frame board"
            board.paste(im.resize((W, PH), Image.LANCZOS), (0, top))
        text = sbm.caption_text(shot)
        font, _ = sbm._fit_font(draw, text)
        l, t0, r, b = draw.textbbox((0, 0), text, font=font)
        draw.text(((W - (r - l)) // 2 - l, top + PH + (STRIP - (b - t0)) // 2 - t0), text, font=font, fill=sbm.TEXT)
        boxes.append({'shot': shot['shot'], 'picture': [0, top, W, top + PH], 'caption': [0, top + PH, W, top + PH + STRIP]})
    out = P / spec['out']
    out.parent.mkdir(parents=True, exist_ok=True)
    board.save(out, format='PNG')
    rec = {'format': f'storyboard_1x{n}_fullframe', 'board': spec['out'], 'board_sha256': sbm.sha256(out), 'width': W,
           'height': board.height, 'boxes': boxes, 'captions': [sbm.caption_text(s) for s in spec['shots']],
           'timing': [{'shot': s['shot'], 'start': s['start'], 'end': s['end']} for s in spec['shots']],
           'cut_times': [s['end'] for s in spec['shots'][:-1]], 'duration': spec['shots'][-1]['end'], 'cropped': False}
    out.with_suffix('.layout.json').write_text(json.dumps(rec, indent=2), encoding='utf-8')


if __name__ == '__main__':
    main()
