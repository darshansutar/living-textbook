"""Prepare and verify the temporary Google Drive transfer to EN2 (rule 24).

    python prepare_xfer.py prepare <project> [--file path ...]
        JPEG q95 copies of storyboards/*.png and assets/*.png (or the --file list) into renders/xfer/,
        plus renders/xfer/manifest.json with sha256, expected EN2 name and the Drive upload reference.
    python prepare_xfer.py verify <project> <names.json>
        names.json = list of the names EN2 video_upload returned (strings, or objects with "name").

The Drive upload, the EN2 video_upload calls and the trash step are MCP tool calls made by Claude, see
skills/lt-iti-animate/SKILL.md. EN2 names its uploads en2ref_<first 16 of sha256>.jpg, so a name match proves
the bytes arrived unchanged.
"""
import argparse, hashlib, json, sys
from pathlib import Path


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def prepare(a):
    from PIL import Image
    proj = Path(a.project).resolve()
    out = proj / 'renders' / 'xfer'
    out.mkdir(parents=True, exist_ok=True)
    srcs = [proj / f for f in a.file] if a.file else sorted((proj / 'storyboards').glob('*.png')) + sorted((proj / 'assets').glob('*.png'))
    items = []
    for s in srcs:
        if not s.exists():
            sys.exit(f'missing {s}')
        im = Image.open(s)
        if im.mode != 'RGB':
            im = im.convert('RGB')
        j = out / (s.stem + '.jpg')
        im.save(j, 'JPEG', quality=95, subsampling=0)
        h = sha(j)
        items.append({'source': str(s.relative_to(proj)), 'jpeg': str(j), 'sha256': h,
                      'en2_name': f'en2ref_{h[:16]}.jpg', 'drive_ref': f'sha256:{h}:{j}'})
        print(s.name, '->', j.name, items[-1]['en2_name'])
    (out / 'manifest.json').write_text(json.dumps(items, indent=1))
    print(len(items), 'files; manifest at', out / 'manifest.json')


def verify(a):
    proj = Path(a.project).resolve()
    man = json.load(open(proj / 'renders' / 'xfer' / 'manifest.json'))
    raw = json.load(open(a.names))
    names = {(x['name'] if isinstance(x, dict) else x) for x in raw}
    bad = [m for m in man if m['en2_name'] not in names]
    for m in bad:
        print('MISSING/CORRUPT', m['source'], 'expected', m['en2_name'])
    print('OK all', len(man), 'uploads match' if not bad else f'{len(bad)} to redo')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest='cmd', required=True)
    p = sp.add_parser('prepare'); p.add_argument('project'); p.add_argument('--file', action='append', default=[]); p.set_defaults(f=prepare)
    v = sp.add_parser('verify'); v.add_argument('project'); v.add_argument('names'); v.set_defaults(f=verify)
    a = ap.parse_args()
    a.f(a)
