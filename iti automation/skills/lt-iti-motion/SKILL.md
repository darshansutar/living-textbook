---
name: lt-iti-motion
description: Build ITI MOTION scenes and the workbench at Ep1 quality (painted PNG cutouts, real animation, VFX, SFX, wipes with a hold). Use after the narration audio is accepted.
---

# ITI motion scenes and workbench

**Rule 0, start fresh:** follow this skill and `../../RULES.md`, not how an earlier episode was made. Use another approach only if the user says so in chat, and record it under `overrides` in `episode_state_<ep>.json`. The reference for LOOK and QUALITY is Ep1 scene 2 (`projects/iti-fitter-m1-safety/motion/compositions/s2.html`, draft8, approved), read through `skills/lt-motion-scene/SKILL.md`. That is the quality bar, not a recipe to copy content from.

Read `../../RULES.md` rules 41-45 and the motion rules M1-M15 (approved 2026-12-07; they are binding, no own style), `skills/lt-motion-scene/SKILL.md` (all sections), `skills/lt-images/SKILL.md`, `skills/lt-lab/SKILL.md`, the memory notes `feedback_motion-scene-style`, `feedback_motion-creative-rules` and `feedback_one-picture-per-codex-call`.

## Motion scenes (rule 41)
1. Audio is accepted and timed first (`lt-iti-assemble`); build on the real durations from `audio/narration.json` plus the gaps in lt-motion-scene section 4 (0.7 s between lines, 2.2 s before a section change).
2. **Cutouts:** list every hero object the narration names. Make each as a painted PNG cutout, one Codex call per picture, own references only, about 7 short rules, Ep1 painted storybook style (attach `visuals/panels/S1A_S1.png` or the Ep1 cutouts as style references), transparent background, no text, letters or digits in the picture. Reject and redo wrong poses. Never replace a cutout with a flat SVG icon.
3. **Animate** as in lt-motion-scene section 3: one large hero at a time, camera move per phrase with parallax, drop-in with overshoot, behaviours (devices work, things fill, spin, light), callout rings with leaders, shadows, dust and light shafts, three-tile section intros, section wipes with a 1 s hold and big numeral titles.
4. **SFX** cut to the action (lt-motion-scene section 6), mixed under the voice.
5. Almost no text: no sentence captions. Digits that are the teaching point (emergency numbers) appear as a large hero overlay, not in a caption.
6. Check with `hyperframes check`, read snapshot contact sheets, render a numbered draft mp4, open an HTML review page for the user. Say what was not watched or heard.

## Workbench (rules 42, 44, 45)
Copy Ep1's workbench exactly (`build_lab_hazard.py` kit, `wb.js`, `workbench.css`). Board objects are **code-drawn isometric solids**, never painted PNGs; pictures only on answer cards. Tap or choose tasks; drag only if the script needs it. Animation and SFX on each action, shake on a wrong answer, Mute, real-click Playwright test. UI wording by Codex, approved by the user. **No own style or decisions (rule 45):** anything different from Ep1 needs the user's OK first.

## Delegation (rule 43)
When a build is handed to a helper agent, the brief names rules 41-45, the skills above and the Ep1 reference build, and never allows "simple drawn shapes" or captions as a shortcut.
