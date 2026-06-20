# senso·red — browser extension

The web piece, lifted onto your real tabs. The page you're reading stays clear only while
your body keeps it alive: go still and it dissolves (blur + desaturation + a dark veil); move
or make a sound and it surges back. The `senso·red` word floats above the veil as the last
ember. This is what the iframe "preview on a real site" path could only gesture at — an
extension dims the *live* page, sidestepping the X-Frame-Options wall entirely.

Same thesis as the web piece: **watched openly, only in the moment.** Everywhere else you're
watched in secret and kept forever; here every signal is read and dropped the same frame, and
nothing ever leaves your machine.

## Install (unpacked, for development)

**Chrome / Edge / Brave / Arc (any Chromium):**
1. Go to `chrome://extensions`.
2. Turn on **Developer mode** (top-right).
3. Click **Load unpacked** and choose this `extension/` folder.
4. Pin the extension, click its icon, grant **sound** (and/or **motion**), then **begin**.
5. Open any tab and go quiet — watch it dissolve. Speak or move — watch it return.

The first time you grant a sense, Chrome shows its own mic/camera permission prompt for the
extension. The webcam indicator light coming on is intended — that red light is the piece.

## How it works (architecture)

One scalar, `life` (0→1), decays while you're quiet and is driven up by sensory energy. It is
computed in exactly one place and painted onto every tab.

```
┌─────────────────┐   life   ┌──────────────────┐  paint  ┌────────────────────┐
│  offscreen.html  │ ───────▶ │  background.js    │ ──────▶ │  content.js (×tab)  │
│  mic + camera    │          │  (service worker) │         │  shadow-DOM overlay │
│  + LifeEngine    │          │  relay + state    │         │  blur · veil · ember │
└─────────────────┘          └──────────────────┘         └────────────────────┘
        ▲  controls / on-off            ▲  on-off, life %
        └───────────────────────────────┴──────────  popup.html (the ask + switch)
```

- **`src/life-engine.js`** — the exact decay/rise engine from the web piece (`decayPerSec`
  0.063 → ~15s fade; deadzoned input so only deliberate exertion counts). Dependency-free,
  liftable; this is the whole reason it was written as a module.
- **`src/offscreen.html` / `offscreen.js`** — an [offscreen document](https://developer.chrome.com/docs/extensions/reference/api/offscreen)
  (MV3's only place a service-worker extension can use `getUserMedia` + rAF). It reads mic
  amplitude and 64×48 camera frame-motion, runs the engine, and broadcasts only the single
  `life` number. The signals never leave this document.
- **`src/background.js`** — the service worker. Owns no sensors; coordinates the offscreen
  doc, relays `life` to every tab, and remembers on/off + granted senses in
  `chrome.storage.session` (resets when the browser closes — ephemeral by design).
- **`src/content.js`** — injected into every tab. Paints a fixed overlay inside a **closed
  shadow root** (so no page CSS can touch it and it can't touch the page) using
  `backdrop-filter` to dissolve the page beneath it. `pointer-events:none` — the page stays
  fully usable; the fade is purely something you see.
- **`src/popup.html` / `popup.js`** — the threshold: grant sound / motion, then begin; shows a
  live `alive` meter.

## Privacy (the thesis, enforced)

- **No network egress, anywhere.** The manifest's `connect-src 'none'` forbids extension
  pages every network channel; there is no `fetch`/XHR/WebSocket/beacon in the code (grep it).
  Host permissions are used *only* to inject the local fade — never to read or send page data.
- **No analytics, no third-party scripts, no trackers.**
- Camera/mic tracks are genuinely `track.stop()`-ed on revoke and on stop — never paused.
- No sensor values persist — not in storage, not in messages beyond the live frame.
- The content overlay never reads the page; it only dims it.

> Reviewer-facing note: `<all_urls>` host permission exists solely to draw a local visual
> overlay on tabs. No page content is accessed, collected, or transmitted. See PUBLISHING.md
> for the data-use disclosures.

## Status / limitations (v0.1)

- Desktop Chromium is the primary target (offscreen API is Chromium). Safari port: see
  PUBLISHING.md.
- Sensors are mic + camera; device tilt/shake is a phone gesture and not used on desktop.
- `life` is relayed to all tabs; only the visible tab actually composites the blur.

See **PUBLISHING.md** for how to ship this to the Chrome Web Store, Safari (App Store), Edge,
and Firefox — and how to promote it.
