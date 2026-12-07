---
name: lt-iti-assemble
description: Generate ITI narration audio, measure EN2 cuts, stitch clips to the narration and keep endings animated. Use after clips are rendered.
---

# ITI audio and assembly

**Rule 0, start fresh:** follow this skill and `../../RULES.md`, not how an earlier episode was made. Use another approach only if the user says so in chat, and record it under `overrides` in `episode_state_<ep>.json`.

Read `../../RULES.md` section F, `skills/lt-audio/SKILL.md` and `skills/lt-assembly/SKILL.md`.

## Audio
Ask the user for the narrator voice at this stage. Ep1 used Varsha with `eleven_v3`.

**English narration, Devanagari transliteration of the first two words only in the TTS text (rule 28a).** The approved narration stays English. Then:
1. Copy `../../templates/tts_config.template.json` to `<project>/tts_config_<ep>.json` and fill the voice, the `names` map (character and place names in Devanagari), `pronounce` notes, and `skip` for lines the player draws (such as MCQ option lines).
2. `python tools/build_tts.py needs <project> <ep>` lists each line's first two words in `tts_openers_needed_<ep>.json`.
3. Claude writes the two-word Devanagari opener for each into `openers`: the **transliteration** of those same two English words (English sounds in Devanagari letters, spoken in English, never a Hindi translation: "At the" is "ऐट द"). Never write homophone words in Devanagari ("नो", "वेट"). Lines with a digit, a year or "wet" stay English via `full_english`.
4. `python tools/build_tts.py build <project> <ep>` writes `tts_<ep>.json` and two Codex audio prompts. The tool refuses a bad opener or a missing one.
5. Run the prompts through Codex and ElevenLabs, then whisper-check every file. Captions in the player keep the English `text`.

Generate the lines through Codex and ElevenLabs, then `python pipeline/harvest_audio.py --project <project> --name <run>`. Never stretch or speed a line.

## Measure cuts
`python tools/stitch.py cuts <clip.mp4> [--thr 0.08]` prints scene-change times. EN2 cuts drift up to about 0.5 s from the printed times. Lower the threshold if a cut is missed (0.25 missed Ep1 cuts, 0.08 found them). Write the measured cuts into `stitch_plan.json`.

## Stitch
`python tools/stitch.py build <project> <ep>` reads `stitch_plan.json` (template `../../templates/stitch_plan.template.json`). Spans sit about 0.15 s inside each measured cut. Narration lines play back to back at the original speed. Picture and narration must agree within 0.06 s, or the build stops.
Span end values: a number, `"rest"` (fill the remaining narration), or `"+line:<audio id>"` (start plus that line's length).

## Endings
The last screen of the episode (and any screen marked `must_animate_end`) must not end on a frozen frame. The build runs a freeze check on the finished file and fails if the last 1.5 s is frozen. Fix it with a `video_continue` extension render, not a hold.

## Beats
Beat screens (`.bN`) follow rule N8: four lines, medium, close-up, question. Their clips get the same stitch treatment. A continuation clip may be needed when narration runs longer than the picture.
