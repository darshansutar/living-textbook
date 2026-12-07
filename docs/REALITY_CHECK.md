# Reality check - compare with real life before scripting and before planning visuals

Added 2026-11-14 at the user's request, after a main switch board render came out as a blank grey slab with a giant lever: an object nobody has seen in real life, at the wrong size, with no cables and the wrong action.

**Rule.** Before writing a script (lt-script) and again before planning visuals (lt-visual-plan, lt-images), look up how every object, place and action in the episode really looks and works in India, on the web, and write it down. Scripts, storyboards, image prompts and animation prompts follow that record. Review (lt-review) checks every clip against it.

## What to check for every item

For each object, place, person-role and action that appears on screen:

| Field | Question |
|---|---|
| `identity` | What exactly is it in real Indian use (the specific kind, e.g. "ICDP iron-clad main switch with side lever beside the meter, kit-kat fuses on a wooden board", not "switch board")? Which variant fits this place, region and year? |
| `size` | Real dimensions, and its size against an adult (hand, shoulder, knee). Keep the same size in wide and close shots. |
| `orientation` | How it is mounted or placed: wall, floor, bench; which face points where; which side the handle, lever, plug or spout is on; ON/OFF or open/closed directions. |
| `height_position` | Mounting height or position by standard or common practice (e.g. meter and main switch boards about 1.5 m above floor, near the entry). |
| `parts_connections` | Visible parts that make it readable: cables in and out, pipes, labels-free markings, fixings. What it is connected to in the scene (the cable from the board to the socket). |
| `use` | How a person really operates or handles it: grip, hand, motion, sequence, safety practice. The narration and storyboard action must be this motion. |
| `perspective` | How it reads from the planned camera positions: the face visible in the wide shot, what the close-up shows, depth relative to people and walls, consistent with the scene master. |
| `details` | Indian specifics: plug type (3-pin Type D/M), wire colours (red phase, black neutral, green earth in common site wiring), materials, brand-free look, wear and dirt of a real site or village. |
| `sources` | Links to the real photos, standards, manuals or product pages used (prefer photos from India; IS codes, NCERT for facts). |
| `mismatches` | (review) What our panels or clips get wrong against the fields above, by clip and shot. |

Places get the same treatment (room size, materials, light, where the doors, windows, sockets and boards are), and so do actions (how a real person climbs a ladder, gives first aid, tests a leaf).

## Where it is recorded

`projects/<slug>/reality_<episode>.json`: one entry per item, with the fields above and the clips or screens where it appears. Reference pictures go to `projects/<slug>/refs/reality/<item>/` (the source URL is kept next to each image). Pictures that are copyrighted are for our reference only: never sent as a generation reference unless the licence allows it.

## When

1. **Script (lt-script):** before writing the narration, list the episode's items and check each. The story only uses actions that are physically right (the hand pulls the side lever down; no "palm on the cover").
2. **Visual plan and images (lt-visual-plan, lt-images, lt-stills):** every shot description and image prompt states the item's `identity`, `size` against a person, `orientation`, `height_position`, `parts_connections` and the real `use`, copied from the record. Wide and close shots of the same item agree.
3. **Animation (lt-animation):** the EN2 prompt names the real motion and its direction.
4. **Review (lt-review):** the visual pass compares every shot with the record and logs `mismatches`; any mismatch is `needs_fix`.

Exit evidence: `reality_<episode>.json` exists and is complete before the script is shown to the user, and is cited in `plan.json` shots (`reality` field: the item ids in the shot).

## Scale: measure, don't trust the picture (added 2026-11-14)

Image models drift on scale: in one chapter the bricks came out twice their real size, so the hall looked squat, the windows small and low, and the main switch board twice its real size - even with the sizes written in the prompt.

1. **Write the real sizes into the prompt as comparisons the model can see** (user decision 2026-11-14: no code-built layout guides). Size every item against the door (2.1 m), an adult (1.7 m; shoulder 1.45 m, hip 0.9 m), a hand or a finger, and brick courses (8.5 cm, about 30 per storey): "the board is about as wide as a man's shoulders, its centre at his shoulder height", "the window top is level with the door top". Never attach an earlier picture whose sizes are wrong as a reference.
2. **Measure every generated image before accepting it.** Use a known real size in the picture as a ruler (brick course 8.5 cm, brick 23-24 cm, door 2.1 m, an adult 1.6-1.75 m) and check room height, opening sizes and sill heights, the size and height of every fixed item, and prop sizes against the hand or body. Record the numbers in the review. Anything more than about 20 % off is rejected.
3. **Props at real size relative to each other** on one prop sheet, and the same size again when placed in a scene.

## Visible side: draw what THIS camera can see (added 2026-11-14)

Image models draw each object from its familiar presentation side - a grip with the fingers showing, a phone screen facing us, a face turned to us - whatever the camera position. They also thicken thin things (wires, cords, handles) so they read. Example: an over-the-shoulder shot from behind Sagar showed his fingers on the main switch lever, which that camera cannot see; it must show the back of his hand.

1. **Work out the visible side per shot.** For every hand, face, screen, dial, handle, plug and tool, decide from the camera position which side faces the camera, and write it in the shot description in camera terms: "we see the BACK of his right hand - knuckles and wrist toward us, fingers wrapped round the far side of the lever and hidden, palm not visible"; "the phone's screen faces him; we see only its back"; "we see the back of his head, not his face".
2. **State the camera position first in every shot prompt** ("we look over his right shoulder from behind"), then list what that camera can and cannot see.
3. **Real thickness for thin things**, stated against a finger or thumb in the prompt: service cable about thumb thick (15-20 mm), extension cord about pencil thick (7-9 mm), drill cord thinner (6 mm), conduit about 20-25 mm, house wire cores 3-4 mm, a main switch lever about a palm wide and finger thick.
4. **Review:** for every hand, face, screen and handle, ask "can this camera see this side?" Any panel showing a side the camera cannot see, or a wire or handle at the wrong thickness, is `needs_fix`.
5. **Never write "left/right" for an object's own sides.** The model reads left and right from the camera, so "meter on the left, switch on the right" came out swapped twice. Say where things are relative to something in the frame: "the switch box on the half nearer the doorway, its lever on its doorway side; the meter further from the doorway". Use frame-left / frame-right only for the picture itself.
6. **Anchor sizes to something in the same frame.** "As wide as a man's shoulders" fails when no man is in the picture; "half as wide as the doorway beside it, its top one-sixth of the doorway's height below the door top" worked. Pick the anchor that is visible in that shot.
7. **Things on a side wall are seen at an angle.** Say so ("seen at the same steep angle as the bricks around it"); otherwise the model paints them flat-on to the camera.
