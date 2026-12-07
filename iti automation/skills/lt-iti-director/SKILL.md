---
name: lt-iti-director
description: Director composition pass for ITI episodes - plan every scene like a film with establishing, medium, medium close-up and close-up shots, then validate shot_plan.json. Use after narration approval and before any panel.
---

# ITI director pass

**Rule 0, start fresh:** follow this skill and `../../RULES.md`, not how an earlier episode was made. Use another approach only if the user says so in chat, and record it under `overrides` in `episode_state_<ep>.json`.

Read `../../RULES.md` section C. This pass sits on top of `starling/starling-director`, `starling-cinematography` and `skills/lt-visual-plan`. It adds the film grammar below. Where starling says "exactly three shots per storyboard", follow rule 9a instead: every clip has 2 or 3 shots, chosen from the narration it covers (about 5-10 s of narration gets 2 shots, about 10-15 s gets 3), never 1, endings included. Times are contiguous and a clip is at most 15 s.

## Output: `shot_plan.json` (template `../../templates/shot_plan.template.json`)
Per scene: `axis` (who stands left or right, which way they face), `key_objects` (hazards and reveal objects), and clips with shots. Per shot: `id`, `size` (establishing | medium | medium_close | close), `angle` (eye | low | high | ots), `subject`, `purpose` (why this cut), `line` (narration line id), `camera`, `action` (short caption, matches the panel), `start`, `end`, and optional `shows` (key objects visible).

## How to direct a scene
1. Ask Codex for the director plan (`python tools/iti_episode.py director <project> <ep>` writes the prompt). Codex plans the shots, not Claude.
2. Open with an establishing shot only if the viewer needs the place. At most one per scene, always first.
3. Default coverage: establishing, medium on the action, close-up on the key object or reaction, medium to move on.
4. Talking-style moments alternate medium close-ups. Never two shots in a row with the same size and angle.
5. Every hazard or reveal object gets a close-up insert before the question about it is asked.
6. Fix the axis once per scene. Characters keep their screen side and look direction across cuts.
7. Every cut has a purpose: a look, a gesture, a sound, new information. Not variety alone.
8. The picture is what the narration line says at that time. Add nothing the line does not mention.
9. Story beats: medium, close-up on what the question is about, then the question.
10. Run `python tools/lint_shotplan.py shot_plan.json`. The lint rejects: all wide shots, repeated size and angle, a second establishing shot, an establishing shot that is not first, key objects without a close-up, missing axis, purpose or line, broken timing.
11. The user approves the plan. Only then run `python tools/iti_episode.py approve director <project> <ep>`.

## Review notes
Say plainly which items you checked and which you did not. Missing inspection stays "unverified".
