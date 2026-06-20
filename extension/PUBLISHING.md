# Publishing & promoting senso·red

This is an art-piece extension that requests microphone and camera. That combination gets
**extra review scrutiny** on every store — so the privacy story isn't just the concept, it's
the thing that gets you approved. Lead with it everywhere.

---

## 0. Pre-flight (do once, reuse everywhere)

- [ ] **Icons** — already generated (`icons/16,32,48,128`). For Chrome you also want a
      **440×280 small promo tile**; for the listing, **1280×800 screenshots** (1–5).
- [ ] **A 15–30s demo video / GIF** — a tab dissolving as you go quiet, then snapping back when
      you speak. This is the single most persuasive asset for both review and promotion. Record
      with QuickTime screen capture; export a GIF for social.
- [ ] **Privacy policy URL** — required by Chrome and Apple whenever you touch mic/camera. Host
      a one-pager (e.g. at `sensored.m-d-r-n.com/privacy`). Draft text in §5 below.
- [ ] **A landing page** — reuse the live piece at https://sensored.m-d-r-n.com/ and add an
      "Install the extension" link once store URLs exist.
- [ ] **Package** — a clean zip of the folder (no junk):

      cd path/to/sensored/extension
      zip -r ../sensored-extension-0.1.0.zip . -x '*.DS_Store' -x 'PUBLISHING.md' -x 'README.md'

  (Stores accept the README/MD inside; excluding them just keeps the bundle lean.)

---

## 1. Chrome Web Store  *(primary; also covers Edge/Brave/Arc users via the same store)*

1. **Register** as a developer: https://chrome.google.com/webstore/devconsole — one-time **$5**
   fee, Google account.
2. **Create item** → upload the zip.
3. **Listing**: name, summary (132 char), description, category *Fun* or *Productivity*,
   language, the screenshots + promo tile, and the **privacy policy URL**.
4. **Privacy practices tab** (the part that matters here):
   - Declare the **single purpose**: "A visual art piece that dims the current page based on
     the user's microphone/camera activity, to be kept visible by movement and sound."
   - **Permission justifications** (write these verbatim-ish):
     - `offscreen` — "Run microphone/camera capture off the service worker to compute a single
       liveliness value."
     - `tabs` — "Send the liveliness value to open tabs to apply the local fade."
     - `storage` — "Remember on/off and granted-sense state for the session."
     - `host_permissions <all_urls>` — "Inject a local visual overlay to fade the page. No page
       content is read, collected, or transmitted."
   - **Data usage**: check **does NOT collect or use user data**, and certify it. You can
     truthfully tick *no data collected* — the mic/camera are processed locally and never
     leave the device. Reviewers will test this; `connect-src 'none'` backs you up.
5. **Submit.** Review for mic/camera extensions typically takes a **few days to ~2 weeks**;
   be ready for a clarification email. If rejected for "broad host permissions," reply pointing
   to the no-egress CSP and offer a demo video.

**Tip to de-risk review:** consider shipping v0.1 with `activeTab` + on-demand injection
instead of `<all_urls>` content scripts (fade only the tab you invoke it on). It's a much
easier approval, and you can request broad permissions in a later version once you have a
track record. (The current build uses `<all_urls>` for the full cross-tab effect.)

---

## 2. Microsoft Edge Add-ons  *(free, same codebase)*

- https://partner.microsoft.com/dashboard/microsoftedge — **no fee**. Upload the identical zip.
- Same MV3, same offscreen API (Edge is Chromium). Same privacy disclosures.
- Review is usually faster than Chrome. Good second listing for near-zero extra work.

---

## 3. Safari Web Extension  *(macOS + iOS; the highest-effort, highest-prestige port)*

Safari extensions ship **as a native app through the App Store**, so you need:
- An **Apple Developer account** (**$99/yr**) and **Xcode** on macOS.
- Convert the web extension to an Xcode project:

      xcrun safari-web-extension-converter path/to/sensored/extension

  This scaffolds an app wrapper. Open it in Xcode, set bundle id / team, build, and **test in
  Safari** (enable *Develop ▸ Allow Unsigned Extensions* while developing).
- **Caveat — the offscreen API is Chromium-only.** Safari has no `chrome.offscreen`. For the
  Safari port you must move `getUserMedia` into the **popup** or a dedicated extension page that
  stays open, or use a persistent background page. Budget a small refactor of `offscreen.js`
  into a non-offscreen page before this works in Safari. (`background.js`'s relay and
  `content.js`'s painter port unchanged.)
- Archive → **App Store Connect** → submit. Apple review is stricter and slower; the camera/mic
  usage strings (`NSCameraUsageDescription`, `NSMicrophoneUsageDescription`) must explain the
  art purpose plainly.

---

## 4. Firefox (AMO)  *(optional)*

- https://addons.mozilla.org — free, fast review, but **no offscreen API**. Same refactor as
  Safari (run sensors in a background/extension page). Firefox is the most permissive about
  broad host permissions and the friendliest to art/experimental extensions — worth it after
  the Chromium build is stable.

---

## 5. Privacy policy (host this; stores require it)

> **senso·red collects nothing.** The extension reads your microphone's loudness and your
> camera's frame-to-frame motion only to compute a single number — how "alive" the page should
> look — and discards every signal the same moment it's read. No audio, video, image, or
> derived data is recorded, stored, or transmitted. The extension makes no network requests of
> any kind (enforced by a Content-Security-Policy of `connect-src 'none'`). It uses no
> analytics and no third-party code. On/off state is kept only for the current browser session.
> The source is open and auditable.

---

## 6. Promotion — it's an art piece, so promote it like one

The audience isn't "people who need a tool," it's people who like ideas about attention,
surveillance, and the web. Pair every launch with the **demo GIF** and a link to the live
piece.

**Launch beats (in order):**
1. **r/InternetIsBeautiful** — almost the ideal venue for this. Post the live URL + GIF; let
   the extension be the "if you liked this…" follow-up.
2. **Show HN: senso·red — a page you have to keep alive with your body** — link the web piece
   (works instantly, no install) with the extension as the deeper cut. HN responds to the
   privacy-enforced-not-promised angle; mention the `connect-src 'none'` proof.
3. **Product Hunt** — schedule for a Tuesday–Thursday 12:01am PT. Tagline around "watched
   openly, only in the moment." First comment: the thesis + GIF + privacy note.
4. **Design / net-art channels** — Are.na, It's Nice That, Sidebar.io, Web Curios (Imperica),
   Naive Weekly, the Gallery/Awwwards crowd, Hover States. These reward concept over utility.
5. **X/Bluesky/Mastodon** — the GIF first, the idea in one line, the link last. Tag creative-
   coding and privacy folks. Thread the architecture (offscreen → one number → every tab) for
   the dev crowd.
6. **CSS/JS newsletters** — Frontend Focus, JavaScript Weekly, Smashing — angle: "an MV3
   offscreen-document pattern for sensor-driven UI, with zero egress."

**Framing that converts:**
- Lead with the **feeling** (a screen you have to keep breathing on), then the **twist**
  (it's the inverse of surveillance: open + momentary), then the **proof** (view source /
  `connect-src 'none'`).
- The web piece is the funnel — it works with one click and no trust required. Drive people
  there first; the extension is for the converted.
- Keep the voice flat and physical, never bleak. "Keep the candle lit," not "you're fading."

**After launch:** add the store badges to the landing page, and a short "how it's built /
why it forgets" write-up — the privacy architecture is itself shareable content.
