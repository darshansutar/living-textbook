"""Measure EN2 cuts and stitch clips with the approved narration (rules 29, 30).

    python stitch.py cuts <clip.mp4> [--thr 0.08]
    python stitch.py build <project> [--plan stitch_plan.json]

stitch_plan.json: {"fps":25, "audio_dir":"audio", "clip_pattern":"renders/story_{clip}.mp4", "out_dir":"output/story",
  "screens":[{"screen":"e2.s1","lines":["e2_s1_l1",...],"parts":[["S1A",0,"+line:e2_s1_l1"],["S1A",5.7,"rest"]],
              "must_animate_end":true}]}
A part is [clip, start, end]. end is a number, "rest" (fills the remaining narration) or "+line:<audio id>"
(start plus that line's length). Narration lines play back to back at original speed. Picture and narration must
agree within 0.06 s. A finished file whose last 1.5 s is frozen fails when must_animate_end is true (default).
"""
import argparse, json, re, subprocess, sys
from pathlib import Path

VF = "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,fps={fps},setsar=1,format=yuv420p"


def dur(f):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(f)]).decode())


def run(*a):
    r = subprocess.run(list(map(str, a)), capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr[-1500:])
    return r


def cuts(a):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', a.clip, '-vf', f"select='gt(scene,{a.thr})',showinfo", '-an', '-f', 'null', '-'],
                       capture_output=True, text=True)
    t = [float(x) for x in re.findall(r'pts_time:([0-9.]+)', r.stderr)]
    print('clip', round(dur(a.clip), 3), 's; cuts at', [round(x, 2) for x in t])
    print('EN2 cuts drift up to ~0.5 s from the printed times. Put spans ~0.15 s inside these cuts.')


def frozen_end(path, secs=1.5):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'info', '-i', str(path), '-an', '-vf', f'freezedetect=n=-55dB:d={secs}', '-f', 'null', '-'],
                       capture_output=True, text=True)
    starts = re.findall(r'freeze_start: ([0-9.]+)', r.stderr)
    ends = re.findall(r'freeze_end: ([0-9.]+)', r.stderr)
    d = dur(path)
    if len(starts) > len(ends):
        return d - float(starts[-1])
    if ends and d - float(ends[-1]) < 0.05:
        return d - float(starts[-1])
    return 0.0


def build(a):
    P = Path(a.project).resolve()
    cfg = json.load(open(P / a.plan, encoding='utf-8'))
    fps = cfg.get('fps', 25)
    out = P / cfg.get('out_dir', 'output/story')
    out.mkdir(parents=True, exist_ok=True)
    fail = 0
    for sc in cfg['screens']:
        lines = sc['lines']
        ad = lambda l: P / cfg.get('audio_dir', 'audio') / f"{l.replace('.', '_')}.mp3"
        atot = sum(dur(ad(l)) for l in lines)
        parts, known, rest_i = [], 0.0, None
        for i, (c, s, e) in enumerate(sc['parts']):
            if e == 'rest':
                rest_i = i; parts.append([c, s, None]); continue
            if isinstance(e, str) and e.startswith('+line:'):
                e = s + dur(ad(e[6:]))
            parts.append([c, s, e]); known += e - s
        hold = sc.get('hold', 0.0)
        if rest_i is not None:
            parts[rest_i][2] = parts[rest_i][1] + (atot - hold - known)
        vtot = sum(e - s for _, s, e in parts) + hold
        if abs(vtot - atot) > 0.06:
            print(f"FAIL {sc['screen']}: video {vtot:.3f}s vs narration {atot:.3f}s"); fail += 1; continue
        clips = sorted({c for c, _, _ in parts}); idx = {c: i for i, c in enumerate(clips)}
        inp, fc, vs = [], [], []
        for c in clips:
            inp += ['-i', P / cfg.get('clip_pattern', 'renders/story_{clip}.mp4').format(clip=c)]
        for k, (c, s, e) in enumerate(parts):
            fc.append(f"[{idx[c]}:v]trim=start={s:.3f}:end={e:.3f},setpts=PTS-STARTPTS,{VF.format(fps=fps)}[v{k}]"); vs.append(f'[v{k}]')
        n = len(clips)
        for l in lines:
            inp += ['-i', ad(l)]
        fc.append(''.join(vs) + f'concat=n={len(parts)}:v=1:a=0' + (f',tpad=stop_mode=clone:stop_duration={hold:.3f}' if hold else '') + '[v]')
        fc.append(';'.join(f'[{n+j}:a]aresample=48000,aformat=channel_layouts=stereo[a{j}]' for j in range(len(lines))))
        fc.append(''.join(f'[a{j}]' for j in range(len(lines))) + f'concat=n={len(lines)}:v=0:a=1,afade=t=out:st={atot-0.3:.3f}:d=0.3[a]')
        f = out / f"{sc['screen']}.mp4"
        run('ffmpeg', '-y', '-loglevel', 'error', *inp, '-filter_complex', ';'.join(fc), '-map', '[v]', '-map', '[a]', '-t', f'{atot:.3f}',
            '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', f)
        msg = f"{sc['screen']}: {dur(f):.2f}s (narration {atot:.2f}s)"
        if sc.get('must_animate_end', True):
            fz = frozen_end(f)
            if fz >= 1.5:
                msg += f'  FROZEN END {fz:.1f}s - extend with video_continue (rule 30)'; fail += 1
        print(msg, '->', f.relative_to(P))
    sys.exit(1 if fail else 0)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest='cmd', required=True)
    c = sp.add_parser('cuts'); c.add_argument('clip'); c.add_argument('--thr', type=float, default=0.08); c.set_defaults(f=cuts)
    b = sp.add_parser('build'); b.add_argument('project'); b.add_argument('--plan', default='stitch_plan.json'); b.set_defaults(f=build)
    a = ap.parse_args()
    a.f(a)
