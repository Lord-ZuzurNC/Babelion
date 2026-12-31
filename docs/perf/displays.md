# Displays: 16:9 vs 21:9 and touch tablets

Automated QA of the Comfort contracts (ROADMAP, v0.1.0-beta.4) on the production client already built in `client/dist`, at `main` 3ca9978. Run on 2026-12-30 in Chromium (SwiftShader) and Firefox (Playwright v1.65.1 image, Xvfb). An independent production rebuild matched the tested files byte for byte.

This measures what the client does with pointer input and frames. It says nothing about human comfort, which needs player feedback (ROADMAP).

## Result

| Check | Chromium | Firefox |
|---|---|---|
| Display checks (`displays.mjs`), 4 displays × 15 checks | 60/60 | 60/60 |
| Touch phone and tablet layout (`scripts/perf/mobile.mjs`), 19 cases | pass | pass |

## Camera framing

Auto field of view (`client/src/view.ts`), with a 360p PC buffer:

| Display | Buffer | Vertical FOV | Horizontal FOV |
|---|---|---|---|
| 16:9, 1920×1080 and 1280×720 | 640×360 | 68.0° | 100.3° |
| 21:9, 2520×1080 and 1680×720 | 840×360 | 54.9° | 101.0° |

21:9 keeps the horizontal field near 101° and narrows the vertical one, so the scene is not stretched sideways. Compare `*-spawn.png` at the same height.

## Turns, sensitivity and limit

Angles come from the screen positions of the portal signs, converted back through the camera projection. No test hook was added.

- **Equal turns:** a 40 px drag turns 13.75° on every display, in one move or eight, with no spread between signs. The same angle moves a sign 196 px at 1920×1080 and 254 px at 2520×1080, because the same horizontal field spans more pixels.
- **Sensitivity:** horizontal 50% gives 3.44° for 20 px and 200% gives 13.75° (expected 3.44° and 13.75°). Vertical sensitivity stayed at 100%.
- **Rotation limit 90°/s:** a 60 px single move (20.6° without a limit) turns 1.4° to 2.4°, within one frame's budget (4.5° at the 50 ms frame cap). The rest is discarded: 0.000° of further turn in the next 600 ms, so no inertia.

## Stationary motion

The views come from Aleph at spawn, with the fixed "6 simulated sessions" and no input.

- **Off:** the screenshots before and after 5.1 s are identical on all four displays.
- **Gentle and normal:** both views change over 5.1 s (`*-normal.png`).

## Alignment

- **Reticle:** centred to within 1 px on all four displays.
- **Click targets:** clicking the centre of the "Origine" sign walks there, and a second click enters `::1`. That works with Auto FOV, FOV 45° and 90°, and 90p and 540p resolution, on all four displays in both engines. The screenshot just before the second click is `*-origin-*.png`.

A second Chromium check used the real clock at 1920 × 1080 and 2520 × 1080 with all five settings. The default configuration also passed at 2560 × 1080 and 3440 × 1440. Allow the roughly 43 m walk to finish before the second click. An initial four-second wait was too short. The automated test advances the game clock by 17 seconds.

## Touch tablet

`scripts/perf/mobile.mjs` passes in Chromium and Firefox: 19 cases across phone and tablet sizes, portrait and landscape, and six languages. At 1180×820 landscape:

- The page does not scroll.
- The phone measures 346 × 678 px in Chromium and 346 × 639 px in Firefox. Neither panel scrolls internally.
- The close button is 92×44 px, can be tapped and closes the phone.

The world uses Auto resolution with a 236×164 buffer. Screenshots: `*-tablet-1180x820-{world,phone}.png`, plus portrait 820×1180.

## Limitations

- The viewport and touch input were simulated. Only Chromium and Firefox were tested here.
- Pointer input is a mouse drag in Playwright. Keyboard arrow turns and touch-drag turns were not measured. Firefox has no `isMobile`, so there it is only a touch-enabled viewport.
- The limit result depends on the frame length, so only the upper bound is checked.
- Guide cues: the signs, which the guide highlights, are checked. The pixel position of the guide's talk bubble was not checked.
