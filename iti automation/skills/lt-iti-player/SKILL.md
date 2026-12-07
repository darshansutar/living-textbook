---
name: lt-iti-player
description: Build, validate and smoke-test the ITI episode package in the generic player, including beats, mute option and workbench checks. Use after assembly.
---

# ITI player and package

**Rule 0, start fresh:** follow this skill and `../../RULES.md`, not how an earlier episode was made. Use another approach only if the user says so in chat, and record it under `overrides` in `episode_state_<ep>.json`.

Read `../../RULES.md` section G, `skills/lt-package/SKILL.md`, `skills/lt-player-design/SKILL.md` and `skills/lt-lab/SKILL.md`.

## Build
Copy `../../templates/package_plan.template.json` to `<project>/package_plan.json`, list the screens in order, then run `python tools/build_package.py <project>`. It builds `package/chapter.json`, copies the generic player, screens, audio, stills and labs, then runs `pipeline/package.py`. Screen types: title, story, motion, beat, lab, mcq. Rules it enforces:
- One generic player. Never edit `player/` for one chapter.
- Story beats are `video` screens with no `concept` and no `role`, so no topic card appears and the rail stays on Story.
- The recap screen has `role: recap` and ends the loop.
- Narration captions come from the locked narration file, timed with `cum(lines)`.
- Include the Mute option in the Menu and on the U key, in the player and in every lab.

## Validate
`python tools/check_package.py <project>` runs `pipeline/package.py --project`, checks chapter.json (screens exist, media files exist, last screen is a recap, beats have no concept or role, mute present in player and labs), then a Playwright smoke test that steps through the screens and records the video order, topic-card presence and console errors. Copy `test_wb_signs_only.py` for each new workbench and run it with real clicks.

## Say what was not checked
If you did not watch a screen or listen to audio, say so. List every clip and beat that has no user verdict yet.
