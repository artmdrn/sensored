"use strict";
/* ── SERVICE WORKER: the coordinator. ──
   Owns no sensors and no rAF (workers can't). It creates the offscreen document that does,
   relays its single `life` number out to every tab's content script, and remembers the
   on/off + granted-sense state across its own restarts. */

const OFFSCREEN_URL = "src/offscreen.html";
let life = 1;                                   // transient, never persisted
const desired = { active: false, mic: false, cam: false };

/* ---- persisted (session only — resets when the browser closes, by design) ---- */
async function loadState(){
  const s = await chrome.storage.session.get(["active", "mic", "cam"]);
  desired.active = !!s.active; desired.mic = !!s.mic; desired.cam = !!s.cam;
}
async function saveState(){
  await chrome.storage.session.set({ active: desired.active, mic: desired.mic, cam: desired.cam });
}

/* ---- offscreen lifecycle ---- */
async function hasOffscreen(){
  if (!chrome.runtime.getContexts) return false;
  const ctxs = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"] }).catch(() => []);
  return ctxs.length > 0;
}
async function ensureOffscreen(){
  if (await hasOffscreen()) return;
  await chrome.offscreen.createDocument({
    url: OFFSCREEN_URL,
    reasons: ["USER_MEDIA"],
    justification: "Read microphone amplitude and camera motion locally to drive the page-fade. Nothing is recorded or sent."
  }).catch(() => {});
}
async function closeOffscreen(){
  if (await hasOffscreen()) await chrome.offscreen.closeDocument().catch(() => {});
}
function toOffscreen(type){ return chrome.runtime.sendMessage({ type }).catch(() => {}); }

/* push the desired state into the offscreen doc (after it exists / re-announces) */
async function applyDesired(){
  if (!desired.active){ await toOffscreen("off:cmd:stop"); return; }
  await ensureOffscreen();
  if (desired.mic) await toOffscreen("off:cmd:grantMic"); else await toOffscreen("off:cmd:revokeMic");
  if (desired.cam) await toOffscreen("off:cmd:grantCam"); else await toOffscreen("off:cmd:revokeCam");
  await toOffscreen("off:cmd:start");
}

/* ---- relay life to all tabs ---- */
async function broadcast(){
  const tabs = await chrome.tabs.query({});
  for (const t of tabs){
    if (t.id != null && t.id >= 0)
      chrome.tabs.sendMessage(t.id, { type: "paint", active: desired.active, life }).catch(() => {});
  }
}

/* ---- message hub ---- */
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type) return;
  switch (msg.type){
    // from the offscreen document — fire-and-forget, no response
    case "off:ready":     applyDesired(); return;
    case "off:life":      life = msg.life; broadcast(); return;
    case "off:senseState": desired.mic = msg.mic; desired.cam = msg.cam; saveState(); return;

    // synchronous responses
    case "ui:getState":
      sendResponse({ active: desired.active, mic: desired.mic, cam: desired.cam, life }); return;
    case "content:hello":
      sendResponse({ active: desired.active, life }); return;

    // async responses — keep the channel open by returning true below
    case "ui:grantMic":
      (async () => {
        await ensureOffscreen();
        const r = await chrome.runtime.sendMessage({ type: "off:cmd:grantMic" }).catch(() => ({ ok: false }));
        desired.mic = !!(r && r.ok); await saveState();
        sendResponse({ ok: desired.mic });
      })();
      return true;
    case "ui:grantCam":
      (async () => {
        await ensureOffscreen();
        const r = await chrome.runtime.sendMessage({ type: "off:cmd:grantCam" }).catch(() => ({ ok: false }));
        desired.cam = !!(r && r.ok); await saveState();
        sendResponse({ ok: desired.cam });
      })();
      return true;
    case "ui:setActive":
      (async () => {
        desired.active = !!msg.on; await saveState();
        if (desired.active) await applyDesired();
        else { await toOffscreen("off:cmd:stop"); await closeOffscreen(); life = 1; broadcast(); }
        sendResponse({ active: desired.active });
      })();
      return true;
  }
});

chrome.runtime.onStartup.addListener(loadState);
chrome.runtime.onInstalled.addListener(loadState);
loadState();
