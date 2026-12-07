"""Generic ITI episode package builder (generalised from build_package_e1.py).

    python build_package.py <project> [--plan package_plan.json] [--out package] [--no-validate]

Reads package_plan.json (template: templates/package_plan.template.json), builds <out>/chapter.json + chapter.js,
copies the generic player (never edited per chapter), fonts, labs, screen videos, audio and stills, then runs
pipeline/package.py to validate and zip (unless --no-validate).

Screen types in the plan:
  title  {"id","audio_line"}
  story  {"id","role":"hook|explain|recap","video","lines":[...]}   captions from the lines, played back to back
  motion {"id","role","video","cues":"motion/cues.json"}            captions from the cue file
  beat   {"id","video","lines":[...]}                               NO concept and NO role -> no topic card (rule 31)
  lab    {"id","lab":"<folder in labs/>","title","lines":"<prefix>"}
  mcq    {"id","question_lines":[...],"answer":idx,"image","options":[{"text","feedback_line"}]}
A recap screen carries no concept (as in Ep1) and must be the last screen.
Caption and question text always come from the English narration files, never from the TTS text.
"""
import argparse, json, re, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def run(*a):
    subprocess.run(list(map(str, a)), check=True)


def dur(f):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(f)]).decode())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('project')
    ap.add_argument('--plan', default='package_plan.json')
    ap.add_argument('--out', default='package')
    ap.add_argument('--no-validate', action='store_true')
    a = ap.parse_args()
    P = Path(a.project).resolve()
    cfg = json.load(open(P / a.plan, encoding='utf-8'))
    PK = (P / a.out).resolve()
    ep_id = cfg['episode']
    concept = cfg['concept']['id']
    audio_dir = P / cfg.get('audio_dir', 'audio')

    TXT = {}
    for f in cfg['narration_files']:
        for ln in open(P / f, encoding='utf-8'):
            m = re.match(r'^(e\d+\.[\w.]+):\s*(.+)$', ln.strip())
            if m:
                TXT[m.group(1)] = re.sub(r'\s*\{[A-Za-z]+\}$', '', m.group(2)).strip()

    def afile(i):
        return audio_dir / (i.replace('.', '_') + '.mp3')

    def a_rel(i):
        return 'media/audio/' + i.replace('.', '_') + '.mp3'

    def cum(lines):
        t, r = 0.0, []
        for l in lines:
            r.append(round(t, 3)); t += dur(afile(l))
        return r

    def sent_captions(lid, start, end):
        parts = [x.strip() for x in re.split(r'(?<=[.!?])\s+', TXT[lid]) if x.strip()]
        tot = sum(len(p.split()) for p in parts); out = []; c = start
        for p in parts:
            d = (end - start) * len(p.split()) / tot
            out.append({'start': round(c, 2), 'end': round(c + d, 2), 'text': p}); c += d
        return out

    def caps_lines(lines):
        r = []
        for l, s in zip(lines, cum(lines)):
            r += sent_captions(l, s, s + dur(afile(l)))
        return r

    def caps_cues(f):
        d = json.load(open(P / f, encoding='utf-8')); r = []
        for l in d['lines']:
            r += sent_captions(l['id'], l['start'], l['end'])
        return r

    M = PK / 'media'
    for d in ('audio', 'screens', 'stills'):
        (M / d).mkdir(parents=True, exist_ok=True)
    for f in audio_dir.glob('*.mp3'):
        shutil.copy(f, M / 'audio' / f.name)

    def jpg(src, dst, w=1600):
        run('ffmpeg', '-loglevel', 'error', '-y', '-i', P / src, '-vf', f'scale={w}:-2', '-q:v', '3', dst)

    screens, errors = [], []
    for sc in cfg['screens']:
        t, sid = sc['type'], sc['id']
        if t == 'title':
            n = dur(afile(sc['audio_line']))
            jpg(cfg['title_image'], M / 'stills' / f'{ep_id}_title.jpg')
            screens.append({'id': sid, 'type': 'title', 'title': cfg['title'], 'subtitle': cfg['subtitle'],
                            'image': f'media/stills/{ep_id}_title.jpg', 'audio': a_rel(sc['audio_line']),
                            'captions': sent_captions(sc['audio_line'], 0.2, 0.2 + n)})
        elif t in ('story', 'motion', 'beat'):
            shutil.copy(P / sc['video'], M / 'screens' / f'{sid}.mp4')
            caps = caps_lines(sc['lines']) if t != 'motion' else caps_cues(sc['cues'])
            d = {'id': sid, 'type': 'video'}
            role = sc.get('role')
            if t != 'beat' and role != 'recap':
                d['concept'] = concept
            d.update({'src': f'media/screens/{sid}.mp4', 'captions': caps, 'overlays': []})
            if t != 'beat' and role:
                d['role'] = role
            if t == 'beat' and (sc.get('role') or sc.get('concept')):
                errors.append(f'{sid}: a beat must not have role or concept')
            screens.append(d)
        elif t == 'lab':
            shutil.copytree(ROOT / 'labs' / sc['lab'], PK / 'labs' / sc['lab'], dirs_exist_ok=True)
            screens.append({'id': sid, 'type': 'lab', 'concept': concept, 'src': f"labs/{sc['lab']}/index.html", 'title': sc['title'], 'lines': sc['lines']})
        elif t == 'mcq':
            ql = sc['question_lines']
            qa = M / 'audio' / (sid.replace('.', '_') + '_q.mp3')
            inp, fc = [], []
            for k, l in enumerate(ql):
                inp += ['-i', afile(l)]
                fc.append(f'[{k}:a]apad=pad_dur=0.5[p{k}]' if k < len(ql) - 1 else f'[{k}:a]anull[p{k}]')
            run('ffmpeg', '-loglevel', 'error', '-y', *inp, '-filter_complex', ';'.join(fc) + ';' + ''.join(f'[p{k}]' for k in range(len(ql))) + f'concat=n={len(ql)}:v=0:a=1',
                '-c:a', 'libmp3lame', '-q:a', '3', qa)
            jpg(sc['image'], M / 'stills' / f'{sid}.check_scene.jpg')
            screens.append({'id': sid, 'type': 'mcq', 'concept': concept, 'question': ' '.join(TXT[l] for l in ql), 'answer': sc['answer'],
                            'audio': f"media/audio/{qa.name}", 'image': f'media/stills/{sid}.check_scene.jpg',
                            'options': [{'text': o['text'], 'feedback_audio': a_rel(o['feedback_line']), 'feedback_text': TXT[o['feedback_line']]} for o in sc['options']]})
        else:
            errors.append(f'{sid}: unknown type {t}')
    if screens[-1].get('role') != 'recap':
        errors.append('the last screen must be role recap')
    if errors:
        sys.exit('\n'.join('ERROR ' + e for e in errors))

    jpg(cfg['cover_image'], M / 'stills' / 'cover.jpg')
    for f in ('index.html', 'player.js', 'player.css'):
        shutil.copy(ROOT / 'player' / f, PK / f)
    shutil.copytree(ROOT / 'player' / 'fonts', PK / 'fonts', dirs_exist_ok=True)
    ch = {'schema': 'living-textbook/chapter@1', 'language': 'en',
          'chapter': {**cfg['chapter'], 'title': cfg['title'], 'cover': 'media/stills/cover.jpg'},
          'concepts': [cfg['concept']], 'settings': {'vote_seconds': 10, 'captions': True},
          'episodes': [{'id': ep_id, 'title': cfg['title'], 'concepts': [concept], 'screens': screens}]}
    json.dump(ch, open(PK / 'chapter.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    open(PK / 'chapter.js', 'w', encoding='utf-8').write('window.CHAPTER = ' + json.dumps(ch, ensure_ascii=False) + ';\n')
    print('built', PK, len(screens), 'screens')
    if not a.no_validate:
        r = subprocess.run([sys.executable, str(ROOT / 'pipeline' / 'package.py'), '--project', str(P)], cwd=P)
        sys.exit(r.returncode)


if __name__ == '__main__':
    main()
