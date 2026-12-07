---
name: lt-iti-script
description: Write an ITI episode's narration in the Ep1 style (Codex writes, Claude checks) with reality check, open-question gate and lint. Use before any ITI shot plan, panel or render.
---

# ITI script and narration style

**Rule 0, start fresh:** follow this skill and `../../RULES.md`, not how an earlier episode was made. Use another approach only if the user says so in chat, and record it under `overrides` in `episode_state_<ep>.json`.

Read `../../RULES.md` sections A and B first. Then `skills/lt-script/SKILL.md` and `skills/lt-audio/SKILL.md` in the workspace.

## Steps
1. Intake is the episode plan: module, episode, cast (new, first names, Raghu is the instructor), place, scenes.
2. Reality check: research each object and action (India, real size, orientation, real use) and write `reality_<ep>.json`.
3. `python tools/iti_episode.py init <project> <ep>` creates `episode_state.json`. List unresolved facts under `open_questions`. The script gate stays closed until the list is empty.
4. `python tools/iti_episode.py script <project> <ep>` writes `prompts/codex-narration-<ep>.md`. It includes the plan, the reality file, the style rules N1-N11 and `projects/iti-fitter-m1-safety/narration_e1_locked.md` as the example. Run that prompt through `pipeline/codex_run.py`. **The narration text comes from Codex, not from Claude.**
5. `python tools/lint_narration.py <narration file>`. Fix every error. Send corrections back to Codex, never rewrite lines by hand.
6. The narration file stays fully English. Hindi is added only when sending to TTS: see `lt-iti-assemble` (build_tts.py). Check homophones: never write English words in Devanagari. Run faster-whisper on the audio before the user listens, and say plainly if you did not.
7. The user approves the narration. Only then run `python tools/iti_episode.py approve script <project> <ep>`.

## Style (from Ep1 locked narration)
- Story: "Mallesh works at a drilling machine in a government ITI workshop at Jamshedpur." Place, person, what they notice. First names.
- Explain: "Keep guards in position." Short commands to "you". Labels like "Machine safety." on their own line.
- Definition: "PPE means personal protective equipment." / "A mandatory sign is a blue circle with a white symbol."
- Question: "What should Mallesh do first?"
- Beat: four lines - place, who is there, what is noticed, the question.
- Characters never speak.

## Checklist before approval
- [ ] No "class" or "many of you"; no surnames
- [ ] Every line one idea, mostly 8-16 words
- [ ] Every story line is something a picture can show
- [ ] Beats are four lines ending in a question
- [ ] Facts match the syllabus or `reality_<ep>.json`; `open_questions` is empty
