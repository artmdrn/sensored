# senso·red

**Live:** https://sensored.m-d-r-n.com/

A web art piece whose visibility is kept alive by your body. Sit still and it fades toward
near-dark. Move, speak, shake the device — and it surges back, bright. The interaction *is*
the work: a screen you have to keep animating, with your voice and motion, to keep seeing.

**The thesis it argues:** everywhere else, you're watched in *secret* and kept *forever*. Here
you're watched *out loud* — and only for the instant you're in. The seeing dies with the
moment. Openness + ephemerality, the inverse of surveillance.

**This whole repo is public for one reason: the piece's claim is that it forgets, and that has
to be checkable.** No sensor data ever leaves your machine — read the source and confirm it.
The page even forbids itself any network at all via a Content-Security-Policy of
`connect-src 'none'`. "View source" isn't a courtesy here; it's the proof.

## What's in here

- [`index.html`](index.html) — the web piece. Single static file, no backend, no build step.
  Deploy as-is.
- [`extension/`](extension/) — an MV3 browser extension that lifts the same engine onto your
  *real* tabs (dims the live page you're browsing, no iframe wall). See
  [`extension/README.md`](extension/README.md) and [`extension/PUBLISHING.md`](extension/PUBLISHING.md).

## Difficulty

The threshold lets you pick how hard the body has to work to keep the page lit:

- **easy** — a gentle draught; a breath or a word now and then keeps it lit (~27s to fade).
- **normal** — a real candle; keep moving and talking or it slips in ~15s.
- **hard** — a flame in a gale; normal talking won't even register past the deadzone — you
  must shout *and* move without rest, and the instant you let up it's gone in ~6s.

## The core mechanic

A single scalar `life` (0 → 1), owned by one `requestAnimationFrame` loop:

- **Decays** continuously toward 0 while the senses are quiet. Tuned (per difficulty) so total
  stillness reaches near-invisible in ~6s (hard) to ~27s (easy); ~15s on normal.
- **Driven up** by summed sensory energy: microphone amplitude + camera frame-to-frame
  motion + device shake. Loud + moving + shaking pegs it to 1 and holds it there.
- **Maps to the page**: opacity, plus a `blur()` and desaturation so it doesn't merely dim —
  it dissolves, losing focus the way a thing fades from attention. A black veil swallows the
  field at the floor.
- The breathing **senso·red word never fully dies** — it floats above the veil with its own
  opacity floor, the last ember, the thing to revive toward.

A smoothed/eased `vlife` drives the visuals so they never snap frame-to-frame.

`prefers-reduced-motion` is respected: the fade survives, the blur / shudder / breath are
dropped.

## Sensors & privacy (the thesis depends on these being literally true)

Three organs, granted one at a time; the piece is playable with **any subset** — even
mic-only lets a determined user shout the page back to life.

- **Microphone** — amplitude read off an `AnalyserNode`. The number only. Never connected to
  destination, never recorded, no `MediaRecorder`.
- **Camera** — drawn to a 64×48 offscreen canvas, diffed frame-to-frame into one motion
  float, frame overwritten each tick. Never displayed, never stored, never sent. The webcam
  indicator light coming on is intended — it *is* the artwork.
- **Tilt / shake** — `deviceorientation` + `devicemotion` magnitude. iOS requires the tapped
  `requestPermission()` gate. On desktops with no sensor, the dead organ is detected within
  ~1.2s and the user is told plainly.

**Privacy is enforced, not just promised:**

- A `Content-Security-Policy` meta tag sets **`connect-src 'none'`** — the document is
  forbidden every network egress channel (fetch, XHR, WebSocket, EventSource, sendBeacon).
  No sensor value *can* leave. Read it in source; it's the difference between "we don't" and
  "we can't".
- No analytics, no third-party scripts, no trackers.
- Camera/mic tracks are genuinely `track.stop()`-ed on toggle-off **and** when the tab is
  hidden (`visibilitychange`) — never merely paused.
- No sensor values in `localStorage`, URL params, or anywhere persistent.
- `view source` works, so the honesty is checkable.

## Flow

1. **Threshold** — the ask. Three grant-buttons (sound / motion / tilt), each lighting as
   granted. `Begin` unlocks once at least one sense is live. Entry is never gated on all three.
2. **The experience** — the decay starts. Keep the piece's own content lit by moving /
   speaking / shaking. A peripheral mono life-readout makes the struggle legible.
3. **Frame the web** *(secondary, power-user)* — an address input loads a URL in an
   `<iframe>` and applies the same life-fade. Most real sites refuse framing
   (`X-Frame-Options` / CSP `frame-ancestors`); the refusal is detected via load-timeout and
   falls back to a designed in-voice message, then reverts to the candle. Input is validated
   to `http(s)` only and never auto-submitted. The iframe is display-only — the piece never
   reads, scrapes, or transmits anything from the framed site; it only dims it.

## Architecture note — the life engine is liftable (the page IS the extension demo)

`LifeEngine` in `index.html` is a self-contained module. It knows nothing about these
particular sensors or this DOM beyond two injected functions — a `source()` returning summed
sensory energy, and an `onRender(vlife, life, energy)` that paints onto a surface. It can be
lifted whole into a browser-extension content-script to fade a real, live tab the user is
actually browsing — sidestepping the iframe-refusal wall entirely.

That self-contained module is the reason the [`extension/`](extension/) exists at all: the
same engine, pointed at your live tabs instead of this page's own content. The "preview on a
real site" path here is the in-browser approximation; the extension is the real thing.

## Deploy

A single static file with no build step and no hardcoded absolute URLs — serve `index.html`
from any static host. It only needs **HTTPS** (camera/mic require a secure context).

- **Cloudflare Pages:** `npx wrangler pages deploy . --project-name sensored`, then bind a
  custom domain.
- **Any web server / CDN:** drop `index.html` at the web root behind TLS.

## Future

- **Dedicated domain migration** if it gains traction. URLs are already relative/portable.
- **Difficulty + extension parity** — the difficulty modes live in the web piece; porting them
  into the extension popup is a natural next step.
