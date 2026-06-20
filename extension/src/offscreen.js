"use strict";
/* ── OFFSCREEN: the sense organs + the engine, in one private place. ──
   Microphone amplitude and camera frame-motion are read here, summed into one
   `life` scalar, and broadcast to the service worker — which relays it to the tabs.
   The signals themselves never leave this document, never persist, never hit the network
   (the manifest's connect-src 'none' forbids egress from extension pages outright). */

const sense  = { mic: 0, cam: 0 };
const active = { mic: false, cam: false };
let micStream = null, micCtx = null;
let camStream = null, camVideo = null, camRAF = 0;

const engine = createLifeEngine();
const deadzone = (v, t) => (v > t ? (v - t) / (1 - t) : 0);

// only deliberate exertion feeds life; ambient room-tone / sensor jitter reads as nothing
engine.source(() =>
    deadzone(Math.min(1, sense.mic), 0.18)
  + deadzone(Math.min(1, sense.cam), 0.09)
);

// broadcast the smoothed life upstream, throttled (~20 Hz is plenty; tabs ease it to 60 fps)
let lastSend = 0;
engine.onRender((vlife) => {
  const now = performance.now();
  if (now - lastSend < 50) return;
  lastSend = now;
  chrome.runtime.sendMessage({ type: "off:life", life: vlife }).catch(() => {});
});

function reportSenses(){
  chrome.runtime.sendMessage({ type: "off:senseState", mic: active.mic, cam: active.cam }).catch(() => {});
}

/* ── SOUND — amplitude off an AnalyserNode. the number, never the audio.
      not connected to destination, no MediaRecorder, no buffer kept. ── */
async function micOn(){
  if (active.mic) return true;
  try { micStream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch (e) { return false; }
  micCtx = new (self.AudioContext || self.webkitAudioContext)();
  const srcNode = micCtx.createMediaStreamSource(micStream);
  const an = micCtx.createAnalyser(); an.fftSize = 512;
  srcNode.connect(an);                                          // NOT connected to destination
  const buf = new Uint8Array(an.frequencyBinCount);
  active.mic = true; reportSenses();
  (function read(){
    if (!active.mic) return;
    an.getByteTimeDomainData(buf);
    let peak = 0;
    for (let i = 0; i < buf.length; i++){ const x = Math.abs(buf[i] - 128) / 128; if (x > peak) peak = x; }
    sense.mic = Math.min(1, peak * 2.4);                        // overwrite, never summed
    requestAnimationFrame(read);
  })();
  return true;
}
function micOff(){
  active.mic = false; sense.mic = 0;
  if (micStream) micStream.getTracks().forEach(t => t.stop());  // genuinely severed
  if (micCtx) micCtx.close();
  micStream = micCtx = null; reportSenses();
}

/* ── MOTION (camera) — ONLY frame-to-frame pixel change → one float.
      drawn to a 64×48 canvas, diffed, overwritten each frame. never shown, stored, or sent. ── */
async function camOn(){
  if (active.cam) return true;
  try { camStream = await navigator.mediaDevices.getUserMedia({ video: { width: 64, height: 48 } }); }
  catch (e) { return false; }
  camVideo = document.createElement("video");
  camVideo.srcObject = camStream; camVideo.muted = true; await camVideo.play();
  const w = 64, h = 48;
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  let prev = null;
  active.cam = true; reportSenses();
  (function read(){
    if (!active.cam) return;
    ctx.drawImage(camVideo, 0, 0, w, h);
    const cur = ctx.getImageData(0, 0, w, h).data;
    if (prev){
      let diff = 0;
      for (let i = 0; i < cur.length; i += 4){
        diff += Math.abs(cur[i] - prev[i]) + Math.abs(cur[i+1] - prev[i+1]) + Math.abs(cur[i+2] - prev[i+2]);
      }
      sense.cam = Math.min(1, diff / (w * h * 3 * 40));         // one number; pixels discarded next line
    }
    prev = cur;                                                 // only retained: last frame, to diff the next
    camRAF = requestAnimationFrame(read);
  })();
  return true;
}
function camOff(){
  active.cam = false; sense.cam = 0;
  if (camRAF) cancelAnimationFrame(camRAF);
  if (camStream) camStream.getTracks().forEach(t => t.stop());  // webcam light goes dark
  camStream = null; camVideo = null; reportSenses();
}

function stopAll(){ engine.stop(); micOff(); camOff(); }

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type || !msg.type.startsWith("off:cmd:")) return;
  (async () => {
    switch (msg.type){
      case "off:cmd:grantMic": sendResponse({ ok: await micOn() }); break;
      case "off:cmd:grantCam": sendResponse({ ok: await camOn() }); break;
      case "off:cmd:revokeMic": micOff(); sendResponse({ ok: true }); break;
      case "off:cmd:revokeCam": camOff(); sendResponse({ ok: true }); break;
      case "off:cmd:start": engine.start(); sendResponse({ ok: true }); break;
      case "off:cmd:stop": stopAll(); sendResponse({ ok: true }); break;
      default: sendResponse({ ok: false });
    }
  })();
  return true;
});

// announce readiness so the service worker can replay any pending grants/start
chrome.runtime.sendMessage({ type: "off:ready" }).catch(() => {});
