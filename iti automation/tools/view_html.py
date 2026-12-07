"""Make a readable HTML view of a narration file and open it (rule 40: review material is always HTML).

    python view_html.py <narration.md> [--title "Episode 2 narration draft"] [--no-open]

Writes <narration>_view.html next to the file. Scenes become sections, each line shows its id, text, tag and
word count, and the scene shows total words and an estimated spoken time. Option lines (A. B. C. D.) are marked.
"""
import argparse, html, os, re, sys
from pathlib import Path

CSS = """
body{font:17px/1.55 Georgia,'Times New Roman',serif;max-width:900px;margin:32px auto;padding:0 20px;color:#1d2b2a;background:#faf8f3}
h1{font-size:26px;margin:0 0 4px}.sub{color:#667;margin-bottom:24px;font-family:system-ui,sans-serif;font-size:14px}
h2{font:600 18px system-ui,sans-serif;margin:34px 0 4px;padding-top:14px;border-top:2px solid #cdbf9f}
.meta{font:13px system-ui,sans-serif;color:#7a6f55;margin-bottom:8px}
.l{display:flex;gap:12px;padding:5px 8px;border-radius:6px}.l:nth-child(odd){background:#f1ede2}
.id{flex:0 0 112px;font:12px ui-monospace,Consolas,monospace;color:#8a8470;padding-top:4px}
.t{flex:1}.tag{flex:0 0 28px;font:600 11px system-ui,sans-serif;color:#fff;background:#8aa;border-radius:4px;text-align:center;height:18px;margin-top:4px}
.tS{background:#3b7a8c}.tN{background:#6a8f5b}.tC{background:#b2742a}.tM{background:#8a5a9a}
.opt .t{color:#555;font-style:italic}.lab .t{font-weight:700}
"""
LINE = re.compile(r'^(e\d+\.[A-Za-z0-9]+\.[A-Za-z0-9]+):\s*(.*?)\s*(\{([A-Za-z]+)\})?\s*$')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('file')
    ap.add_argument('--title')
    ap.add_argument('--no-open', action='store_true')
    a = ap.parse_args()
    src = Path(a.file)
    scenes, cur = [], None
    for raw in src.read_text(encoding='utf-8').splitlines():
        if raw.startswith('#'):
            cur = {'name': raw.lstrip('# ').strip(), 'lines': []}; scenes.append(cur); continue
        m = LINE.match(raw.strip())
        if m:
            if cur is None:
                cur = {'name': 'Lines', 'lines': []}; scenes.append(cur)
            cur['lines'].append(m.groups())
    title = a.title or src.stem
    total = sum(len(t.split()) for s in scenes for _, t, *_ in s['lines'])
    out = [f'<!doctype html><meta charset="utf-8"><title>{html.escape(title)}</title><style>{CSS}</style>',
           f'<h1>{html.escape(title)}</h1><div class="sub">{sum(len(s["lines"]) for s in scenes)} lines, {total} words, about {round(total/2.4/60,1)} min spoken (estimate at 2.4 words a second). Tags: S story, N normal, C callout, M marker.</div>']
    for s in scenes:
        w = sum(len(t.split()) for _, t, *_ in s['lines'])
        out.append(f'<h2>{html.escape(s["name"])}</h2><div class="meta">{len(s["lines"])} lines, {w} words, about {round(w/2.4)} s</div>')
        for lid, text, _, tag in s['lines']:
            cls = 'l'
            if re.match(r'^[A-D]\. ', text):
                cls += ' opt'
            elif len(text.split()) <= 3 and text.endswith('.'):
                cls += ' lab'
            tg = f'<div class="tag t{tag}">{tag}</div>' if tag else '<div class="tag" style="background:none"></div>'
            out.append(f'<div class="{cls}"><div class="id">{html.escape(lid)}</div><div class="t">{html.escape(text)}</div>{tg}</div>')
    dst = src.with_name(src.stem + '_view.html')
    dst.write_text('\n'.join(out), encoding='utf-8')
    print('wrote', dst)
    if not a.no_open and sys.platform == 'win32':
        os.startfile(str(dst))


if __name__ == '__main__':
    main()
