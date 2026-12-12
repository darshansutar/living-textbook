# ITI episode rules (script to final output)

Source of truth for every ITI episode after M1 Ep1. Each rule names what enforces it. `tools/iti_episode.py`
refuses to start a stage before the stage it depends on is approved (strict gates).

Workspace rules in `AGENTS.md` still apply. These rules add to them and never relax them.

## 0. Start fresh (applies to every stage)
| # | Rule |
|---|---|
| 0 | **Every new episode or module starts fresh from this automation, never from the technique used in an earlier episode.** Do not reuse an old episode's scripts, prompts, shot choices, timings, workarounds or one-off fixes. Take the process only from `RULES.md`, the `lt-iti-*` skills and the tools in this folder; they hold all the information needed. Ep1 files are style examples only (the narration voice) and never a recipe. Use a different approach only when the user says so in chat, and record that decision in `episode_state_<ep>.json` under `overrides`. If the automation is missing something, tell the user and fix the automation first, not the episode. |

## A. Script and story  (skill `lt-iti-script`)
| # | Rule | Enforced by |
|---|---|---|
| 1 | New cast and a new Indian place for every module. First names only, no surnames. The instructor is Raghu. | checklist in skill |
| 2 | Science-style story: hook, problem and question each get their own scene. Motion explanation starts with the solution. | skill |
| 3 | Narration text is written by Codex, never by Claude. Claude only checks it. | skill; `iti_episode.py script` writes the Codex prompt |
| 4 | Say "you", never "class" or "many of you". Predictions get a neutral marker. One idea per phrase. | `lint_narration.py` |
| 5 | Never write English homophones in Devanagari. Check each line with faster-whisper before the user listens. | `lint_narration.py` flags Devanagari; whisper check in skill |
| 6 | Fixed room axis, adult trainee behaviour, researched ITI environment (`reality_<ep>.json`). | gate: `reality` |
| 7 | Continuity: no unplanted objects or places, keep screen direction, the picture equals the line. | `lint_shotplan.py` + skill checklist |
| 8 | Facts come only from the syllabus or the reality check. Open conflicts (e.g. fire number 100 vs 101/112) are resolved before scripting. | gate: `open_questions` must be empty |

## B. Narration style, same as Ep1  (skill `lt-iti-script`)
| # | Rule |
|---|---|
| N1 | Calm third-person narrator, present tense, in story scenes. Explain scenes speak to "you" with commands. |
| N2 | One idea per line, about 8-16 words (warn above 20, error above 26). |
| N3 | Story scenes go place, person, what they notice or do. Every line is something the picture shows. |
| N4 | A story scene may end on a short question naming the character. MCQ options read "A. ..." with a "No. ..." / "Yes. ..." reply each. |
| N5 | Explain scenes use 1-3 word section labels on their own line ("General safety."). |
| N6 | Definitions are plain: "X means ...", "A X is ...", "Use X for Y." |
| N7 | A recap line closes the scene ("Remember, ..." or what the character now knows). |
| N8 | A story beat is exactly four lines: place, who is there, what is noticed, then the question. |
| N9 | No metaphors, jokes or filler. Simple Indian-English words a trainee knows. |
| N10 | Same ids and tag markers as Ep1 (`eN.sK.lN: text {tag}`) so audio and player scripts read the file unchanged. |
| N11 | Characters never speak. "Dialogue" means the narration. |

## C. Director pass  (skill `lt-iti-director`)
| # | Rule | Enforced by |
|---|---|---|
| 9 | Before any panel, a director pass plans each scene like a film: a purpose, size, angle and screen direction for every shot. The pass runs through Codex. | `shot_plan.json`, `lint_shotplan.py` |
| 9a | **Each clip has 2 or 3 shots, chosen from the narration it covers, never 1.** About 5 to 10 s of narration gets 2 shots, about 10 to 15 s gets 3. Endings too. | lint |
| 10 | Mix sizes in a scene: establishing, medium, medium close-up, close-up. Two shots in a row never share size and angle. | lint |
| 11 | Establishing (wide) shot only when the story needs it: at most one per scene and only as its first shot. Everything else is medium or close. | lint |
| 12 | Default coverage: establishing, medium on the action, close-up on the key object or reaction, medium to move on. Dialogue-like moments use alternating medium close-ups. | skill |
| 13 | Every hazard or reveal object gets a close-up insert before the question about it. | lint (`key_objects`) |
| 14 | Eyeline and 180 degree rule: each scene fixes its axis once and keeps it. | lint (`axis` required) |
| 15 | Every cut has a motive: a look, a gesture, a sound or new information. | `purpose` required |
| 16 | The picture matches the narration line at that moment. | `line` required |
| 17 | Story beats are directed too: medium, then close-up on what the question is about, ending on the question. | lint (beat shape) |
| 18 | The director plan is a gate: the user approves it before any panel is generated. | `iti_episode.py approve director` |

## D. Panels and boards  (skill `lt-iti-panels`)
| # | Rule | Enforced by |
|---|---|---|
| 19 | **Create each panel one at a time, never in bulk.** One Codex call per picture, one prompt file, only its own references, about 7 short rules. Inspect each panel before the next. | `iti_episode.py panel` does one panel and stops |
| 20 | Science-LT panel paragraph (place, People: exactly N with costume, first-moment action, closing sentence). Refs = style + cast + one scene master + props sheet. No anchor JSON, no "large", no narration in the prompt. | `iti_episode.py panel` |
| 20a | Approve the scene master and props sheet before panels. Every ok verdict records the seven spatial-fidelity checks. | `iti_episode.py verdict --checks all` |
| 21 | One labelled board per clip (1x1, 1x2, 1x3). Caption `SHOT n | start-end s | CAMERA | ACTION` must match the approved panel. **Boards show each panel whole, never cropped** (full-frame boards, 1024 x 683 per shot); the old fixed starling board cropped heads and key objects. | `build_boards.py` |
| 22 | No text, letters or digits in any generated picture. | review |

## E. Animation (EN2)  (skill `lt-iti-animate`)
| # | Rule | Enforced by |
|---|---|---|
| 23 | Panels and boards approved by the user before any paid render. | gate: `panels` |
| 24 | **Send images to EN2 with the temporary Google Drive method:** JPEG q95 copies, temp folder shared anyoneWithLink, EN2 `video_upload` from the Drive download URL, hash check by EN2 name, then trash the folder. | `prepare_xfer.py` + skill steps |
| 25 | EN2 reference-to-video Ultra only, six-section prompt, closed-lips silence rule, silent soundscape. Render one pilot clip first and have the user review it fully; then submit the rest up front, each once. Never resubmit a slow job. | skill |
| 26 | Record every paid job id in `renders/jobs_<ep>.json`. Keep rejected media and ids. | `iti_episode.py job` |
| 27 | If a clip fails review: one redesigned replacement (simpler staging, same beat), then stop for the user. Re-time to the observed cuts first. | skill |

## F. Audio and assembly  (skill `lt-iti-assemble`)
| # | Rule | Enforced by |
|---|---|---|
| 28 | Narration is ElevenLabs `eleven_v3` through Codex, harvested with `harvest_audio.py`. Voice is asked at the audio stage. Lines play back to back, never stretched. | skill |
| 28a | **English narration, Devanagari transliteration only in the TTS text.** The narration file, captions and player text stay fully English. When sending to TTS, the first two words of each line are written in Devanagari script as a **transliteration**: the same two English words spelled with Devanagari letters, so ElevenLabs speaks them in English. It is never a Hindi translation ("At the" becomes "ऐट द", not "उस"). Character and place names are Devanagari too. The rest of the line stays plain English. A line with a digit or year, or the word "wet", stays English (names still Devanagari). Numbers are spelled only in the TTS text (years as words, emergency numbers digit by digit); captions keep the digits. Never write a transliteration that reads as another word ("नो", "वेट"): keep that word in Latin. Codex writes the narration; Claude writes only the two-word transliterations. | `build_tts.py needs/build` |
| 29 | EN2 hard cuts drift up to about 0.5 s. Measure the real cuts, then trim spans inside them. Picture and narration agree within 0.06 s. | `stitch.py cuts`, `stitch.py build` |
| 30 | The final cliffhanger or recap is animated, never a frozen frame. If the picture is short, extend with `video_continue`. | `stitch.py` freeze check |
| 31 | Beat screens have no `concept` and no `role`, so no topic card appears. | `check_package.py` |

## G. Player and package  (skill `lt-iti-player`)
| # | Rule | Enforced by |
|---|---|---|
| 32 | One generic player. Never change it for one chapter. | skill |
| 33 | Mute option in every player and lab (Menu and U). | `check_package.py` |
| 34 | Workbench quality: real "what is this?" questions, no tick marks over parts, tap and drag guards, tested with real clicks. | skill + a copied workbench test |
| 34a | Build the package with `build_package.py` from `package_plan.json`, not a per-episode script. | `build_package.py` |
| 35 | `package.py` validates and zips. A player smoke test checks screen order and console errors. | `check_package.py` |

## G2. Motion scenes and workbench quality  (skill `lt-iti-motion`)
| # | Rule |
|---|---|
| 41 | **Every MOTION scene is built exactly like Ep1 scene 2 (the approved look), by `skills/lt-motion-scene/SKILL.md`.** Painted PNG cutouts made one picture per Codex call (Ep1 painted storybook style, style refs attached), never flat SVG icons or emoji-like shapes. Real animation: camera moves per phrase with parallax, objects drop in with overshoot, machines and devices behave (spin, switch, gauge, fill, light), callout rings and leaders, soft drop and contact shadows. VFX: dust and light shafts, section wipes with a hold (0.5 s in, 1 s hold, 0.5 s out) and big numeral titles, three-tile section intros. SFX cut to the action (pop, whoosh, tick, click, land, hit) mixed under the voice. One large hero at a time; almost no text (no sentence captions, only tracker, short noun labels and the wipe title). A scene made of simple drawn icons with captions fails review. |
| 42 | **The workbench is built exactly like Ep1's** (`package/labs/iti-m1-ep1-hazard-ppe-signs/`, generator `build_lab_hazard.py`). Every object on a board is **drawn in code as an isometric solid** (box, cylinder, prism, disc, line) with flat shading and hairline edges, colour only where it carries meaning. **No painted PNG on a board.** Pictures (PNG/WebP) appear only on answer cards. Real "what is this?" questions, animation on every action (glow, fly, snap, shake on a wrong answer), SFX, tap and drag guards, Mute (Menu and U), a Playwright test with real clicks. UI wording is written by Codex and approved by the user. |
| 43 | A motion or workbench build is never delegated with permission to "prefer simple drawn shapes". The brief must name rules 41 and 42, the skills and the Ep1 reference build. |
| 44 | **Workbench = the Ep1 workbench player, every module and episode.** Dark isometric boards drawn in code (one lit board per step on its own plinth, contact shadows, light pools), guide card, status pill, progress dots, Mute, Hear again. Tasks are **tap a part** or **choose a picture/text card**; drag and drop only where the script itself needs it (user, 2026-12-07). Spoken lines move on by themselves when they end. Reuse the kit of `build_lab_hazard.py` (see `build_lab_e2wb.py`); test with real clicks plus an audio auto-advance test. No dark-card UI with flat widgets. | skill + tests |
| 45 | **Never use your own style or make your own design decision for a workbench or motion scene.** Copy the Ep1 reference build. Anything that differs (look, layout, task type, object style, wording) needs the user's explicit OK in chat first, recorded under `overrides` in `episode_state_<ep>.json`. If two rules conflict, stop and ask. (user, 2026-12-07) | skill |
| 46 | **Workbench design must be detailed, never "Roblox boxes".** A board of plain isometric cuboids with no features fails review (user, 2026-12-10). Every object is drawn in code (rule 42) but built from its real parts: bevels and rims, seams, bolts and washers, grooves, threads, rope lay, tape, labels, tags, slots, wear and rust where the story needs it. The scene must read with depth and clarity: **soft contact shadows under every object, a pool of light on each lit board, light and dark faces with highlighted edges, ambient sparks / dust / glints where the object calls for them (welding, grinding, cutting), glow on the active part**, background props that make the place real (racks, trolleys, bollards, cones, pallets, floor joints, hazard striping, painted arrows). Contrast and silhouette must be clear at the zoom the step uses. Check by screenshot of every step before showing the user; if a board looks like grey boxes, add detail before review. |
| 47 | **No cartoon outlines in story panels or clips.** Close-ups showed dark ink strokes around faces, hands and objects like a cartoon (user, 2026-12-12). Every panel and clip prompt for close-up and medium shots must say: painterly storybook rendering with soft colour edges, no black or dark outlines, no ink strokes, no cel-shading, no comic line art; edges come from light and colour change. Check every close-up panel for outline strokes before approving it and again on the first rendered frame of each clip. | lt-iti-panels, lt-iti-animate |

### Motion graphics rules M1-M15 (approved by the user 2026-12-07; they sharpen rule 41)
| # | Rule |
|---|---|
| M1 | **Reference:** only Ep1 scene 2 (`motion/compositions/s2.html`, `video/e1_s2_draft8.mp4`). Copy its structure, timing grammar and finish; no own style. Any difference needs the user's OK in chat, logged under `overrides`. |
| M2 | **Narration first:** Codex writes it, the user approves, then audio, then Whisper word cues. Build on the real audio; time is added only between lines (0.7 s; 2.2 s before a section change), never by stretching narration. |
| M3 | **One hero at a time:** the line's named object is the single big hero (about 400-500 px tall, fixed focal box near centre). Similar items swap in the same place. Nothing small in a corner, no pre-reserved empty slots. |
| M4 | **Painted PNG cutouts** for every object and person, Ep1 painted storybook style, one picture per Codex call, own style refs, transparent, no text in the picture. Wrong poses rejected and redone. Never flat SVG icons or emoji shapes. |
| M5 | **Layering and shadows:** clear front-to-back order, drop shadow on every cutout, contact shadow under every figure and machine, overlap only on purpose, no accidental edge contact, no character inside a machine. |
| M6 | **Camera and VFX:** a camera move on every phrase (push-in, pan, wide return, slow drift), background lags (parallax), zoom 1.5 or less; dust and soft light shafts. |
| M7 | **Real behaviour:** machines spin, rattle, wind down; lights flip; vice squeezes; gauges move; things fill; objects drop in with a small overshoot. Items and actions follow `reality_<episode>.json`. |
| M8 | **Callouts:** amber ring on the exact target, thin ink leader, dot, short noun label, inside the 1824 px safe edge. |
| M9 | **Almost no text:** no sentence captions. Only the 01/02/03 tracker (28 px min), short noun labels, the wipe title, and teaching-point digits (emergency numbers) as a large hero. |
| M10 | **Parts and wipes:** each named part gets a three-tile intro on its spoken words. Section change = full-frame dark wipe with numeral and title, 0.5 s in, 1 s hold, 0.5 s out; hidden state changes happen under the wipe. A scene opens with the answer to the story's last question. |
| M11 | **Timing to words:** every visual cued to a word timestamp, written in final post-gap seconds; retime in one pass if gaps change. |
| M12 | **SFX** cut to the action (pop, whoosh, tick, click, land, hit, motor start/run/down, alarm), mixed under the voice (about -16 dB, never above it), never on the first word of a key line. |
| M13 | **HyperFrames build:** tracked-state tweens, `immediateRender:false` on later fromTo, no `tl.call` text swaps, restore containers after wipes, never tween a CSS-set transform, finite repeats, no `Math.random()`, oversized parallax layers. |
| M14 | **Checks before the user sees it:** `hyperframes check` zero errors, contact sheets (start, each section start, each hero swap, last frame), numbered draft mp4 plus HTML review page. State what was not watched or heard. |
| M15 | **Delegation:** any helper brief names these rules and the Ep1 reference, and never allows simple drawn shapes or captions. |

## H. Housekeeping
| # | Rule |
|---|---|
| 36 | Never claim review or listening that was not done. Mark missing inspection as unverified. |
| 37 | After each episode, list every clip and beat that has no user verdict yet. |
| 38 | One timing table (`plan.json`) drives board captions, prompts, render length and edit spans. |
| 39 | Update the project memory note when a stage finishes. |
| 40 | **Always show review material as HTML and open it** (narration, shot plan, boards, reality check), never as a raw .md or .json. `tools/view_html.py` makes the narration view. | `view_html.py` |
