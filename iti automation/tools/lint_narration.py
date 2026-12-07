"""Lint an ITI narration file against rules N1-N11 (Ep1 style).

Usage: python lint_narration.py narration_e2_locked.md [--strict]
File format (same as Ep1):  eN.sK.lN: text {tag}     (headings start with '#')
Exit code 1 when there are errors (with --strict, warnings count as errors).
"""
import re, sys, argparse
from collections import OrderedDict

LINE = re.compile(r'^(e\d+\.[A-Za-z0-9]+\.[A-Za-z0-9]+):\s*(.*?)\s*(\{[A-Za-z]+\})?\s*$')
BANNED = [r'\bclass\b', r'\bmany of you\b', r'\bstudents\b']
FIGURATIVE = [r'\blike a\b', r'\bas if\b', r'\bimagine\b', r'\bmagic', r'\bjourney\b']
DEVANAGARI = re.compile(r'[ऀ-ॿ]')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('file')
    ap.add_argument('--strict', action='store_true')
    a = ap.parse_args()
    errors, warns = [], []
    seen = set()
    beats = OrderedDict()
    n = 0
    for no, raw in enumerate(open(a.file, encoding='utf-8'), 1):
        raw = raw.rstrip('\n')
        if not raw.strip() or raw.lstrip().startswith('#'):
            continue
        m = LINE.match(raw)
        if not m:
            errors.append(f'{no}: not in "id: text {{tag}}" format: {raw[:60]}')
            continue
        n += 1
        lid, text, tag = m.group(1), m.group(2), m.group(3)
        if lid in seen:
            errors.append(f'{no}: duplicate id {lid}')
        seen.add(lid)
        words = len(text.split())
        if words > 26:
            errors.append(f'{no} {lid}: {words} words (N2 error above 26)')
        elif words > 20:
            warns.append(f'{no} {lid}: {words} words (N2 warn above 20)')
        for pat in BANNED:
            if re.search(pat, text, re.I):
                errors.append(f'{no} {lid}: banned wording "{re.search(pat, text, re.I).group(0)}" (rule 4)')
        for pat in FIGURATIVE:
            if re.search(pat, text, re.I):
                warns.append(f'{no} {lid}: figurative wording "{re.search(pat, text, re.I).group(0)}" (N9)')
        if DEVANAGARI.search(text):
            warns.append(f'{no} {lid}: contains Devanagari; make sure no English word is spelt in Devanagari (rule 5)')
        if not re.search(r'[.?!]$', text):
            warns.append(f'{no} {lid}: no end punctuation')
        if len(re.findall(r'[.?!](\s|$)', text)) > 2:
            warns.append(f'{no} {lid}: more than two sentences in one line (N2)')
        bm = re.match(r'(e\d+\.b\d+)\.', lid)
        if bm:
            beats.setdefault(bm.group(1), []).append((lid, text))
    for b, ls in beats.items():
        if len(ls) != 4:
            errors.append(f'beat {b}: {len(ls)} lines, must be exactly 4 (N8)')
        elif not ls[-1][1].endswith('?'):
            errors.append(f'beat {b}: last line must be a question (N8): {ls[-1][1]}')
    print(f'{n} lines checked, {len(beats)} beats')
    for w in warns:
        print('WARN ', w)
    for e in errors:
        print('ERROR', e)
    bad = errors or (a.strict and warns)
    print('FAIL' if bad else 'OK')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
