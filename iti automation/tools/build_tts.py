"""Build TTS text from the approved English narration (rule 28a).

The narration file and the player captions stay fully English. Only the text sent to ElevenLabs changes:
  * the first two words of each line are a Devanagari TRANSLITERATION of the same two English words (the opener,
    written by Claude): English sounds in Devanagari letters, spoken in English, never a Hindi translation
  * character and place names are Devanagari everywhere in the line
  * the rest stays plain English
  * a line with a digit or a year, or listed in full_english, stays fully English (names still Devanagari)
  * numbers are spelled for speech: years as words (1948 -> nineteen forty-eight), 3-digit numbers digit by digit
    (101 -> one zero one); captions keep the digits; any other number must be listed in "number_words"

    python build_tts.py needs <project> <ep>   -> tts_openers_needed_<ep>.json (id + the first two words)
    python build_tts.py build <project> <ep>   -> tts_<ep>.json + prompts/codex-audio-<ep>-p1/p2.md

Config: <project>/tts_config_<ep>.json
  {"narration":"narration_e2_locked.md", "voice":"kL06KYMvPY56NluIQ72m",
   "names":{"Mallesh":"मल्लेश","Raghu":"रघु"}, "pronounce":{"Jamshedpur":"Jam-shed-pur"},
   "skip":["e2\\.s7\\.l33"], "full_english":["e2.s3.l9"],
   "openers":{"e2.s1.l1":"मल्लेश वर्क्स"}}
openers[id] must be the Devanagari transliteration of exactly the first two words of the line (Devanagari only).
"""
import argparse, json, re, sys
from pathlib import Path

DEV = re.compile(r'[ऀ-ॿ]')
LATIN = re.compile(r'[A-Za-z]')
HOMOPHONES = ['नो', 'वेट']  # read as "no" and "weight": keep these words in Latin (lt-motion-scene section 8)
TAG = re.compile(r'\s*\{[A-Za-z]+\}\s*$')


def read_lines(P, cfg):
    skip = [re.compile(s) for s in cfg.get('skip', [])]
    out = []
    for ln in open(P / cfg['narration'], encoding='utf-8').read().replace(' ', ' ').splitlines():
        m = re.match(r'^(e\d+\.[\w.]+):\s*(.*?)\s*$', ln)
        if not m:
            continue
        i, t = m.groups()
        t = re.sub(r'\s{2,}', ' ', TAG.sub('', t)).strip()
        if any(s.search(i) for s in skip):
            continue
        out.append((i, t))
    return out


def english_only(t, i, cfg):
    return i in cfg.get('full_english', []) or bool(re.search(r'\d', t)) or bool(re.search(r'\bwet\b', t, re.I))


ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
TEENS = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']


def two_digits(n):
    if n < 10:
        return 'oh ' + ONES[n]
    if n < 20:
        return TEENS[n - 10]
    return TENS[n // 10] + ('-' + ONES[n % 10] if n % 10 else '')


def spell_numbers(t, extra=None):
    """Years are spoken as words (1948 -> nineteen forty-eight); three-digit numbers digit by digit
    (101 -> one zero one, for emergency numbers). The captions keep the digits. Other numbers raise an error."""
    extra = extra or {}

    def year(m):
        y = int(m.group(0))
        return f"{two_digits(y // 100)} {two_digits(y % 100)}" if y % 100 else f"{two_digits(y // 100)} hundred"
    for k, v in extra.items():
        t = re.sub(r'\b' + re.escape(k) + r'\b', v, t)
    t = re.sub(r'\b(?:1[5-9]\d\d|20\d\d)\b', year, t)
    t = re.sub(r'\b\d{3}\b', lambda m: ' '.join(ONES[int(c)] for c in m.group(0)), t)
    if re.search(r'\d', t):
        raise ValueError('number not handled, add it to number_words: ' + t)
    return t


def apply_names(t, names):
    for en, dv in sorted(names.items(), key=lambda kv: -len(kv[0])):
        t = re.sub(rf'\b{re.escape(en)}\b', dv, t)
    return t


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=['needs', 'build'])
    ap.add_argument('project')
    ap.add_argument('ep')
    a = ap.parse_args()
    P = Path(a.project).resolve()
    cfg = json.load(open(P / f'tts_config_{a.ep}.json', encoding='utf-8'))
    lines = read_lines(P, cfg)
    names, openers = cfg.get('names', {}), cfg.get('openers', {})
    if a.cmd == 'needs':
        need = [{'id': i, 'first_two_words': ' '.join(t.split()[:2]), 'text': t} for i, t in lines
                if not english_only(t, i, cfg) and i not in openers]
        (P / f'tts_openers_needed_{a.ep}.json').write_text(json.dumps(need, ensure_ascii=False, indent=1), encoding='utf-8')
        print(len(need), 'lines need a two-word Devanagari opener ->', f'tts_openers_needed_{a.ep}.json')
        return
    out, errs, miss = [], [], []
    for i, t in lines:
        words = t.split()
        if english_only(t, i, cfg):
            tts = t
        elif i in openers:
            op = openers[i].strip()
            if not DEV.search(op) or LATIN.search(op):
                errs.append(f'{i}: opener must be Devanagari only: {op}')
            if any(h in op.split() for h in HOMOPHONES):
                errs.append(f'{i}: opener contains a homophone trap word (keep it in Latin)')
            if len(op.split()) > 3:
                errs.append(f'{i}: opener has {len(op.split())} words, it replaces exactly the first two')
            tts = ' '.join([op] + words[2:])
        else:
            miss.append(i); tts = t
        try:
            tts = spell_numbers(tts, cfg.get('number_words'))
        except ValueError as e:
            errs.append(f'{i}: {e}'); continue
        out.append({'id': i, 'file': 'audio/' + i.replace('.', '_') + '.mp3', 'text': t, 'tts_text': apply_names(tts, names)})
    if miss:
        errs.append(f'{len(miss)} lines have no opener (run needs): {miss[:6]}')
    ids = [x['id'] for x in out]
    if len(ids) != len(set(ids)):
        errs.append('duplicate ids')
    if errs:
        sys.exit('\n'.join('ERROR ' + e for e in errs))
    json.dump(out, open(P / f'tts_{a.ep}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    pron = ' '.join(f"Say '{k}' as {v}." for k, v in cfg.get('pronounce', {}).items())
    head = (f"You are the narration-audio step of the Living Textbook workflow. Use your connected ElevenLabs tool (text-to-speech) to generate one file per line below. "
            f"Use voice ID {cfg['voice']} and model eleven_v3. Speak each text exactly as written, with no additions, no omissions and no sound-effect or emotion tags. "
            "The first two words of most lines are English words spelled with Devanagari letters: say them as the English words they spell, in English, never as Hindi words, then continue in clear Indian English. Names written in Devanagari are names: say them as such. "
            "Do not translate or change anything.\n\n")
    tail = ("\nSpeak as a warm instructor addressing a trainee in an ITI workshop: clear, unhurried, simple Indian English. "
            "Short title lines are slide titles: say them plainly and briefly, with a clean stop. Say abbreviations as separate letters. " + pron + "\n\n"
            "Generate every line, in order; do not skip any. creative_generate_speech does not return the file link by itself: right after each generation, call creative_get_flow_run_status "
            "with the flow_id and session_ids the generation returned, repeating until the run is complete, and take the audio URL from that result. "
            "Write that exact download URL on its own line in your reply as `URL <file> <url>` (the harvest script finds the files only through these URLs). "
            "Try to save each returned audio file into this working directory at the given path. If you cannot download it, that is fine: do not retry other ways.\n\n"
            "END your reply with a JSON array and nothing after it, one object per file:\n"
            f'[{{"file": "audio/{a.ep}_s1_l1.mp3", "generation_id": "<id>", "history_id": "<id or null>", "voice_id": "<voice>", "model": "eleven_v3"}}]\n'
            "If no ElevenLabs tool is available to you, say so plainly and stop. Do not modify any other files.\n")
    (P / 'prompts').mkdir(exist_ok=True)
    half = (len(out) + 1) // 2
    for n, chunk in enumerate([out[:half], out[half:]], 1):
        body = ''.join(f'{k}. {x["file"]} — "{x["tts_text"]}"\n' for k, x in enumerate(chunk, 1))
        (P / 'prompts' / f'codex-audio-{a.ep}-p{n}.md').write_text(head + body + tail, encoding='utf-8')
    print(len(out), 'lines ->', f'tts_{a.ep}.json', 'and 2 Codex audio prompts. Whisper-check the audio before the user listens.')


if __name__ == '__main__':
    main()
