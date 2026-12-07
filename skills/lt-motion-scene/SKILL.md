---
name: lt-motion-scene
description: Build a MOTION scene (ITI and any Living Textbook explainer scene made of PNG cutouts) in HyperFrames - continuous narration thread, word-synced timing, one large hero at a time, correct layering, minimal text, section wipes, camera moves and cut-to-action sound effects. Reference build is ITI Fitter M1 Safety E1 scene 2 (draft8, approved style 2026-12-04).
---

# Living Textbook - Motion scene (cutouts + HyperFrames)

Scenes of type `MOTION` in `script_e1.json` (ITI chapters) are built here, not with EN2. Painted stills, labs and EN2 clips keep their own skills. Reference implementation (copy its structure, do not invent a new one): `projects/iti-fitter-m1-safety/motion/compositions/s2.html`, `motion/build_sfx_s2.py`, `motion/cues_v3.json`, draft `video/e1_s2_draft8.mp4`. The user approved this look on 2026-12-04 ("this is cool").

## 1. Order of work

1. **Narration first, written by Codex** (never by Claude). It follows the thread rules in section 2. The user approves the text.
2. **Audio.** First two words of every line are written in Devanagari (Claude writes these; the rest stays English) and sent to ElevenLabs `eleven_v3` through Codex (`skills/lt-audio`). The user listens and accepts every line. Back up the old audio and `narration.json` before a regenerate (ids are reused, files get overwritten).
3. **Update the bookkeeping** the new lines change: `tts_e1.json`, `script_e1.json` (screen ids and narration lists, split scenes as `s6a`/`s6b`, renumber later scenes), `plan.json`.
4. **Word timings.** Run faster-whisper (`small.en`, `device=cpu`, int8, word timestamps) on each line. Store `cues_*.json`.
5. **Build the master audio** with the gaps in section 4 and set the clip `data-duration` to its length.
6. **Compose** `compositions/s<n>.html` (section 3 and 5), then build the SFX track (section 6).
7. **Check and look.** `hyperframes check --json` (zero errors), then `snapshot --at ...` across the whole scene and read the contact sheets. Fix, repeat. Then render a numbered draft (`video/e1_s<n>_draftN.mp4`), open it for the user, and wait for the review. Never claim you listened to or watched what you only checked in frames.

## 2. Narration thread (applies to every MOTION scene)

- One continuous thread from the story scene: each scene opens from the line before (Patil sir's question leads into the checks). Facts come from the team script, in its order, with nothing added, nothing dropped, no "the source says", no standards or definitions that are not in the script.
- Third person about the cast, "you" for rules. No dialogue. Sentences up to 18 words, **one idea per line**, so one line = one picture. Say the abbreviation once with its meaning (PPE, MCB) only where the script gives it.
- Timing is never a reason to cut a fact. If a scene gets long, split it (Scene 6 became 6a "Isolate the supply" and 6b "First aid").

## 3. Composition rules (the approved style)

Research behind these (2026-12-04): a single focal point per beat built from size, then contrast and depth ([artofstyleframe](https://artofstyleframe.com/blog/visual-hierarchy-motion-graphics/), [Fotor](https://www.fotor.com/blog/do-you-actually-need-motion-graphics/)); motion itself directs the eye ([Adobe community, focus and motion](https://community.adobe.com/t5/after-effects-discussions/new-ae-tutorial-motion-design-essentials-29-focus-and-motion/td-p/12876791)); drop and contact shadows separate overlapping layers and ground figures ([Apple Motion, shadows](https://support.apple.com/guide/motion/motn17c681ed/mac), [Princeton cel shadows](https://gfx.cs.princeton.edu/proj/cel_shadows/petrovic2000.pdf)); avoid accidental tangents between edges ([animation principles](https://skills.sh/dylantarre/animation-principles/solid-drawing-mastery), secondary source).

1. **One hero at a time, large.** Whatever the narration names (tie, scarf, ring, tool, gauge, caliper) is the single focus, about 400-500 px tall at a fixed focal position (the `.hero` box, near the centre). A run of similar items swaps **in the same position** by scale/fade, so the eye does not travel. Never show small tiles in a side corner.
2. **Make room only on arrival.** Do not leave an empty slot for what comes next. When a new hero arrives, the standing subject (Mallesh, the machine) slides or fades aside at that moment, and returns when the hero leaves.
3. **Layering and overlap.** Overlap only on purpose. Stack in a clear front-to-back order with a drop shadow on every cutout and a soft contact shadow under every standing figure and machine. Callouts attach to an exact point on their target (drawn amber ring, thin ink leader, dot, small-caps noun). The character never stands inside or in front of a machine and no two cutouts touch edges by accident. Symbols that are meant to overlap (the red prohibition sign over the chuck) are allowed.
4. **Almost no text.** No lower-third sentences. Allowed: the 01/02/03 section tracker (28 px minimum), short noun labels on objects (44 px for a hero label), the section wipe title. Hide the tracker during close-ups that would cross it.
5. **Section intro = three tiles.** When the narration names the parts ("three parts: general, personal, machine"), three open columns with hairline rules rise in, each tile and its numbered title landing on its spoken word. The tracker docks after the tiles leave.
6. **Section changes = wipe with a hold.** A full-frame dark wipe with the big numeral and title, in 0.5 s, holds 1 s, out 0.5 s, placed in the long gap (below). Do the hidden state changes (camera reset, which objects are on stage) while the frame is covered.
7. **Camera.** A camera move per phrase, not a static frame: push-ins on the thing named, a pan from chest to feet, wide returns, a slow drift in the opening. The background plate lags the camera (parallax). Keep zoom at 1.5 or less; put the subject at a screen x (`cx`) that leaves room for the callout label to its right (labels must end inside the 1824 px action-safe edge). Light dust and soft light shafts keep an empty background alive.
8. **Real behaviour.** The machine spins (streaks), rattles, winds down when switched off; the switch light flips ON to OFF; the vice squeezes; the gauge needle moves; an emergency stop gives a red edge tint. Objects drop in with a small overshoot. All real items and actions follow `reality_<episode>.json` (`docs/REALITY_CHECK.md`).
9. **PNG-first, thin or no borders, no overlapping boxes** (`feedback_motion-creative-rules`). Painted cutouts come from Codex, one picture per call. A pose that reads wrong (a straight-arm press read as a salute) is rejected and redone as a new pose.

## 4. Timing

- Narration is never stretched or squeezed. Time is added **between** lines: 0.7 s between lines, 2.2 s before a section change (the wipe needs it). Scene length = narration + holds.
- Cue every visual to a word timestamp: the object appears on its spoken word, the ring draws as the word starts. Times in the composition are written in final (post-gap) seconds.
- If gaps change, retime in one pass: map every time literal by the shift of the line it belongs to, then hand-place the wipes and their covered-state switches.

## 5. Building it in HyperFrames (what went wrong before)

- Use tracked-state tweens (`TW(sel, t, to, dur, ease)`): every tween starts from where the last one ended, written in time order per selector. Use `immediateRender: false` on every later `fromTo`, or the first frame shows the wrong state.
- Do **not** swap text with `tl.call` (callbacks are skipped when the page seeks). Use one element per variant (`#wipe2`, `#wipe3`).
- A container that is faded out stays out: restore it explicitly (Mallesh vanished from 38 s on because `#man` had been hidden at a wipe).
- Never tween a property that CSS also sets on the same element (`transform`); animate inside wrappers (`#mjit` for the machine rattle, `#mwrap` for scale/position).
- Looping motion uses a finite `repeat`, never `-1`. Dust and any "random" values are computed from the index, never `Math.random()`.
- Wide floor and parallax layers extend well past the frame so a zoom never shows an edge.
- Do not delete with wildcards in the project (`rm assets/vo/*` is blocked by the safety check); overwrite or back up with `cp`.

## 6. Sound effects (cut to the action)

Research: effects are placed on the frame where an element moves or lands; typical set is pop (enter), whoosh (transition), tick/click (emphasis) ([Morphic](https://morphic.com/resources/use-cases/sound-effects-for-explainer-videos), [Davies Aguirre](https://contra.com/s/lFq7rMRQ-sound-design-for-explainer-videos-60s)). No source gave mix levels, so the levels below are our own tested defaults.

- Every cue comes from a **time written in the composition**, listed in `build_sfx_s2.py` (`(time, sound, gain)`), mixed to `assets/sfx_s2.wav` and added as an `<audio id="sfx" data-volume="0.45">` clip. In draft8 the final mix measured -16.3 dB mean with the voice alone at -16.4 dB, so effects sit under the voice.
- Map: object enters = `pop`; wipe in and out, camera slide, character slide = `whoosh`; callout ring draw = `tick`; tick mark, strike-through, guard snap, switch = `click`; something lands (vice, workpiece) = `land`; red no-sign or stop press = `hit`; machine on = `motor_start`, running = `motor_run`, off = `motor_down`; "goes wrong" = `alarm`. Machine and alarm sounds are synthesised in the script from numpy (no third-party audio); the rest are in `sfx/library`.
- Keep peaks at or below 0.9 before the clip volume; never put an effect on top of the first word of a line that matters.

## 7. Review checklist before showing the user

- One hero per beat, large; nothing small in a corner; no pre-reserved gaps.
- Callouts land on their targets; no character-in-machine overlaps; shadows present.
- No sentence-length text on screen; tracker readable (28 px or more) and never crossed by a close-up.
- Every wipe has its 1 s hold; every line has a camera or object change on its words.
- `check` clean; contact sheets read at the start, each section start, each hero swap, the stop moment and the last frame.
- SFX present on every named action; mix does not exceed the voice.

## 8. Rules learned on M1 Episode 1 (user review, 2026-12-04) - apply to every episode

**Voice-over**
- Narration text is written by Codex, and the user approves it before any audio is made. Claude only writes the Devanagari openers (`tts_text`).
- **Devanagari trap:** never write an English word in Devanagari when it can be read as another word. "नो" is read as "no", so "Know the area..." became "Yes, no. The area..." (step 6 of the workbench). Keep such words in Latin ("यस. Know the area..."). The same rule covers "वेट" (weight) and any homophone.
- **"wet"** must be said like "get". Keep a line that contains "wet" fully in English (no Devanagari opener) and add "wet rhymes with get, never weight" to the Codex audio prompt.
- **Check every generated file** with faster-whisper (`small`, cpu, int8, `language="en"`, word timestamps) against the written text. Any extra, missing or changed word means regenerate that line. Whisper cannot judge accent, so the user still listens; never say you listened.
- **Fix one line without a re-render:** write a small Codex prompt (`prompts/codex-audio-fix-*.md`, variants `_a/_b/_c`), harvest it, back the old file up in `audio_v2_backup/`, copy the chosen file over the id's file, update `tts_e1.json`, patch the scene's `master_s<n>.wav` at that line's cue span (level-matched), remix `master + 0.45 * sfx`, and mux it into the existing mp4 (`-c:v copy`) as the next draft. Check the remix against the old track first (correlation 0.9998 in the proof).
- Lines in the lab (`e1_sN_lab_<key>.mp3`) get the same checks as story lines.
- **Years and numbers with a Devanagari opener are read in Hindi** (E2: "1948" became "unnees sau adtalis"; "Mines", "docks" also slipped). Write years in English words ("nineteen forty-eight") and keep any line that carries a year, number or tricky English noun fully in English (no Devanagari opener). Emergency numbers are said digit by digit ("one zero one") in `tts_text`; the caption keeps the digits.
- `check_audio.py tts_eN.json [id-prefix]` compares each file with its written text and prints real word differences (names and Japanese terms such as Seiri are approximate in Whisper; judge by ear).
- A mid-line name may stay in Latin or Devanagari; whisper spellings of "Mallesh"/"Patil sir" vary, so accept them unless the user flags them.

**Story and ending clips (EN2)**
- The picture shows only what the narration says. Recap sentences get calm staging. The ending is **one locked panel**: no walking, no extra props, no action the narration does not mention. A rejected case: Mallesh walking to the switch box and touching the lever while the narration only said "the fire alarm starts ringing".
- Put the cue on the sentence: the alarm rings as the line about the alarm starts. Time narration to the clip, not the other way round.
- Never let a hand hold or touch an object the story does not use (a pipe was read as part of the action). Keep figures at a believable distance from what they touch.
- EN2 clips are 3:2 (1152x768). In the package they sit on a blurred 16:9 backdrop (`build_package_e1.py`), never cropped. Narration starts are aligned to the clip boundaries.

**Workbench (lab) quality**
- Same standard as the smart-switch lab: one lit board per step on its own plinth, other zones hidden, contact shadows, light pools, detailed props.
- **No tick marks or labels over a part the learner has to tap.** A found hazard glows green and a chip names it.
- **Each decision is a real question** ("What kind of sign is this?" with four answers). The screen never shows the answer first.
- Tap targets: a later-drawn pad sits on top. Test with **real mouse clicks at each element's centre**, never `dispatchEvent` (that hid an overlap bug).
- New on-screen prompt text (hints, chips) is UI copy: show it to the user.
- Mute-mode tests do not check audio. Say so.

**Package and test**
- Build with a project script (`build_package_e1.py` is the model): screen videos, captions from `cues_*.json` (sentence split by word count), `chapter.json`, then `pipeline/package.py`.
- Motion scenes use `role: "explain"` (no topic card over them); the ending uses `role: "recap"` and **no `concept`** (otherwise the topic card covers it). The check's question text is the scenario plus the question, with one combined audio file.
- Run `test_player_walkthrough.py` (Playwright: title, every video, the lab to its Continue button, the check wrong then right, the ending) with zero console errors before telling the user it works.
- Publishing to GitHub only when the user asks (en2-labs/living-textbooks folder plus a standalone private repo).

## 9. Opening and parts (user, 2026-12-04)
- A motion scene opens with the answer to the story's last question, then explains. It never describes the lesson ("the question guides...", "three parts of...") before giving the answer.
- Each part (e.g. general / personal / machine safety) gets its own intro slide at its first spoken word. Count them against the narration; none may be missing.
- Words match the picture (stop button vs switch off). Check frames at the word timestamps.
