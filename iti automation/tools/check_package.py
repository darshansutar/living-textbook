"""Validate the ITI package and smoke-test the player (rules 31, 33, 35).

    python check_package.py <project> [--no-browser]

1. runs pipeline/package.py --project <project>
2. checks package/chapter.json: media files exist, beat screens (*.bN) have no concept/role, each episode's last
   screen is a recap, mute option exists in player.js and in every lab
3. Playwright smoke test: steps through the screens, prints the video order, topic cards on beats, console errors
"""
import argparse, json, re, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('project')
    ap.add_argument('--no-browser', action='store_true')
    a = ap.parse_args()
    P = Path(a.project).resolve()
    r = subprocess.run([sys.executable, str(ROOT / 'pipeline' / 'package.py'), '--project', str(P)], capture_output=True, text=True, cwd=P)
    print(r.stdout[-600:], r.stderr[-400:])
    if r.returncode:
        sys.exit('package.py failed')
    pk = P / 'package'
    ch = json.load(open(pk / 'chapter.json', encoding='utf-8'))
    E = []
    for ep in ch['episodes']:
        scr = ep['screens']
        for s in scr:
            for k in ('src', 'image', 'audio'):
                if s.get(k) and not (pk / s[k]).exists():
                    E.append(f"{s['id']}: missing {k} {s[k]}")
            if re.search(r'\.b\d+$', s['id']) and (s.get('concept') or s.get('role')):
                E.append(f"{s['id']}: beat has concept/role, a topic card would show (rule 31)")
        last = scr[-1]
        if last.get('role') != 'recap':
            E.append(f"{ep['id']}: last screen {last['id']} is not role recap")
    pj = pk / 'player.js'
    if not re.search(r'mute', pj.read_text(encoding='utf-8', errors='ignore'), re.I):
        E.append('player.js has no mute option (rule 33)')
    for lab in sorted((pk / 'labs').glob('*/index.html')) if (pk / 'labs').exists() else []:
        if not re.search(r'mute', lab.read_text(encoding='utf-8', errors='ignore'), re.I):
            E.append(f'{lab.parent.name}: lab has no mute option (rule 33)')
    for e in E:
        print('ERROR', e)
    if not a.no_browser:
        try:
            from playwright.sync_api import sync_playwright
            with sync_playwright() as p:
                b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
                pg = b.new_page(viewport={'width': 1366, 'height': 768}); errs = []
                pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
                pg.on('pageerror', lambda e: errs.append(str(e)))
                pg.goto((pk / 'index.html').as_uri()); time.sleep(2)
                seen = []
                for _ in range(sum(len(e['screens']) for e in ch['episodes'])):
                    v = pg.query_selector('video')
                    if v:
                        seen.append((pg.evaluate("v=>v.currentSrc.split('/').pop()", v), bool(pg.query_selector('.topic-card'))))
                    btn = pg.query_selector('button:has-text("Next")')
                    if not btn:
                        break
                    btn.click(force=True); time.sleep(1.2)
                print('video order (file, topic card):', seen)
                for f, tc in seen:
                    if re.search(r'\.b\d+\.mp4$', f) and tc:
                        E.append(f'{f}: topic card on a beat')
                print('console errors:', errs)
                E += [f'console error: {x}' for x in errs]
        except ImportError:
            print('playwright missing, browser smoke test skipped (UNVERIFIED)')
    print('FAIL' if E else 'OK')
    sys.exit(1 if E else 0)


if __name__ == '__main__':
    main()
