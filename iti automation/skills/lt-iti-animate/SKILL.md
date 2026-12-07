---
name: lt-iti-animate
description: Send ITI panels and boards to EN2 with the temporary Google Drive method and render clips on Ultra. Use after panels are approved by the user.
---

# ITI animation (EN2)

**Rule 0, start fresh:** follow this skill and `../../RULES.md`, not how an earlier episode was made. Use another approach only if the user says so in chat, and record it under `overrides` in `episode_state_<ep>.json`.

Read `../../RULES.md` section E, `skills/lt-animation/SKILL.md` and `starling/starling-animation-pack`. Building or editing this skill does not authorise a render. Paid renders need the `panels` gate.

## Send images: temporary Google Drive method (always)
1. `python tools/prepare_xfer.py prepare <project>` makes JPEG q95 copies of every board and asset in `renders/xfer/` and writes `renders/xfer/manifest.json` with sha256 and the expected EN2 name `en2ref_<first 16 of sha256>.jpg`.
2. Create a temporary Drive folder with `create_file` (folder). Upload each JPEG with `create_file`, using the file reference form `sha256:<hex>:<absolute path>` for the content.
3. Share the folder with `share_file`: `anyoneWithLink`, reader.
4. In EN2, call `video_upload` with `https://drive.google.com/uc?export=download&id=<fileId>` for each file.
5. `python tools/prepare_xfer.py verify <project> <names.json>` compares the EN2 names with the manifest. A mismatch means a corrupt upload: redo that file.
6. Trash the temporary Drive folder with `trash_file`.
Never put the EN2 MCP URL, credentials or the user's details in a file or Drive name.

## Prepare each clip prompt (matches starling-animation-pack)
- Per shot, write a **visible inventory** (cast, positions, posture and gaze, objects, fixed fittings such as switch, cable state, sign, vice) and an **ordered reference map**. Compare it with the approved board panel and record `shot_inventory_match`. The board panel is the composition authority; asset sheets give identity and material only. Reject sheet, turnaround or prop-plate leakage.
- Name the style in `detailed_description`: **2D animation** (flat painted panels). Keep outlines, colours and materials; never convert style.
- Quiet narration with no supported movement: only a slow 3-5% zoom-in or a small pan inside each shot, people, machine, cable and sign unchanged, same light and shadows. Never invent activity.
- Plan each shot with a 1-2 s buffer beyond its narration and record the printed cut times; re-time to the observed cuts later.
- Record the intent before each tool call and the job id straight after it.

## Render
- `video_guide mode=reference` first. Six sections: subject_definitions, summary "[reference generation] ...", retention_analysis, detailed_description (350-500 words, closed-lips silence rule), overall_soundscape "Silent visual sequence; approved original narration is added during assembly.", non_diegetic_music N/A.
- `quality=true` (Ultra). The board is the per-shot composition authority; asset sheets give identity and material only.
- **Pilot first:** render one representative clip (default S1A, which carries the cable, scale and clamp checks), and the user reviews its complete playback. Only then submit the remaining clips once, all together, so they share warm containers. Never resubmit a slow job; call `studio_queue` and `video_status` (arg `job_id`).
- Record each job: `python tools/iti_episode.py job <project> <ep> <clip> <job_id> "<note>"`.
- Continuations (extensions): `video_continue` (arg `job_id`, `take=frame`) then `video_generate image=<name>` using the I2VA format: first line "For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced."
- Download the finished video with curl from the signed `video_url`.

## Review
Apply the seven spatial-fidelity checks (scale_proportion, perspective_depth, separation_clearance, support_contact, orientation_construction, occlusion_order, spatial_continuity) plus action fidelity, shot order and cut timing, silent narration visuals and no burned-in text, throughout the motion, not only on sampled frames. The user watches the complete clip; sampled sheets do not certify it.
Extract frames and a contact sheet. Record each flagged flaw. If a clip fails review, redesign that scene once with simpler staging that keeps the same beat, style, identities and audio timing (fresh board checked first), re-review it fully, then stop for the user. Keep the clip id and attempt history. The user gives the clip verdict; record it in the jobs file.
