"use strict";
/* ── POPUP: the ask + the switch. ── */
const $ = (id) => document.getElementById(id);
const orgMic = $("org-mic"), orgCam = $("org-cam"), toggle = $("toggle"), note = $("note");
const meterFill = $("meterFill"), pct = $("pct");
const state = { active: false, mic: false, cam: false, life: 1 };

function send(type, extra){ return chrome.runtime.sendMessage(Object.assign({ type }, extra)); }

function render(){
  orgMic.classList.toggle("live", state.mic);
  orgCam.classList.toggle("live", state.cam);
  const granted = state.mic || state.cam;
  toggle.classList.toggle("off", !state.active);
  toggle.textContent = state.active ? "stop · let the web rest"
                    : granted        ? "begin · keep the web lit"
                    :                  "grant a sense, then begin";
  toggle.disabled = !granted && !state.active;
  toggle.style.opacity = toggle.disabled ? ".4" : "1";
  meterFill.style.transform = `scaleX(${Math.max(0, Math.min(1, state.life)).toFixed(3)})`;
  pct.textContent = Math.round(state.life * 100) + "%";
}

async function refresh(){
  const s = await send("ui:getState").catch(() => null);
  if (s){ Object.assign(state, s); render(); }
}

orgMic.addEventListener("click", async () => {
  if (state.mic){ note.textContent = "sound stays on while the extension runs."; return; }
  note.textContent = "asking for the microphone…";
  const r = await send("ui:grantMic").catch(() => ({ ok: false }));
  state.mic = !!(r && r.ok);
  note.textContent = state.mic ? "it can hear you. a word will hold the page." : "sound denied — your call. motion still works.";
  render();
});
orgCam.addEventListener("click", async () => {
  if (state.cam){ note.textContent = "the red light is on — that's the piece."; return; }
  note.textContent = "asking for the camera…";
  const r = await send("ui:grantCam").catch(() => ({ ok: false }));
  state.cam = !!(r && r.ok);
  note.textContent = state.cam ? "the red light is on — it sees that you moved, never how you look."
                               : "motion denied — note the light never came on.";
  render();
});
toggle.addEventListener("click", async () => {
  const r = await send("ui:setActive", { on: !state.active }).catch(() => null);
  if (r) state.active = !!r.active;
  note.textContent = state.active ? "every open tab is breathing now. keep it lit." : "the web rests. nothing is listening.";
  render();
});

refresh();
setInterval(refresh, 300);   // keep the live readout moving while the popup is open
