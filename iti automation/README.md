# ITI automation

Rules, skills and tools for every ITI episode after M1 Ep1, from scripting to the final package.
Building this folder does not authorise a production run. Workspace rules in `AGENTS.md` still apply.

- `RULES.md` the full rules table (43 rules plus N1-N11 narration style)
- `skills/lt-iti-*/SKILL.md` one skill per stage
- `tools/` scripts that enforce the rules
- `templates/` plan templates to copy

## Rule 0: start fresh
Every new episode or module starts from this folder, not from how an earlier episode was made. Do not copy old
scripts, prompts, timings or workarounds. A different approach needs the user's say-so in chat and is recorded
as an `overrides` entry in `episode_state_<ep>.json`. If the automation lacks something, fix the automation first.

## Stage order and gates (strict)
| Stage | Skill | Tool | Gate you approve |
|---|---|---|---|
| 1 Reality and open questions | lt-iti-script | `iti_episode.py init` | `reality` |
| 2 Narration (Codex writes) | lt-iti-script | `iti_episode.py script`, `lint_narration.py` | `script` |
| 3 Director plan (Codex writes) | lt-iti-director | `iti_episode.py director`, `lint_shotplan.py` | `director` |
| 4 Panels, one at a time | lt-iti-panels | `iti_episode.py panel` + `verdict`, `build_boards.py` | `panels` |
| 5 Send to EN2 (temporary Drive) and render | lt-iti-animate | `prepare_xfer.py`, `iti_episode.py job` | `clips` |
| 6 TTS text, audio, cuts, stitch | lt-iti-assemble | `build_tts.py`, `harvest_audio.py`, `stitch.py` | |
| 6b Motion scenes and workbench (Ep1 quality) | lt-iti-motion | HyperFrames, Codex cutouts, `lt-motion-scene` | |
| 7 Package and player test | lt-iti-player | `build_package.py`, `check_package.py` | `package` |

## Quick start for a new episode
```
cd "<living-textbook>/projects/<project>"
python "../../iti automation/tools/iti_episode.py" init . e2
python "../../iti automation/tools/iti_episode.py" status . e2
```
`approve` only moves a gate when the earlier gate is open, so a stage cannot start early. Run `approve` only after
the user has approved that stage.
