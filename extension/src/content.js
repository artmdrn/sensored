"use strict";
/* ── CONTENT SCRIPT: the painter, in every tab. ──
   Receives one number (`life`) and dissolves the page toward it — blur + desaturation +
   a dark veil — using a single fixed overlay in an isolated shadow root, so no page CSS
   can touch it and our styles can't touch the page. The senso·red word floats above the
   veil as the last ember. The overlay is pointer-events:none — the page stays usable;
   the fade is purely something you see. */
(() => {
  if (window.__sensoredContent) return;            // guard against double-injection
  window.__sensoredContent = true;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  let host = null, overlay = null, ember = null;
  let active = false, target = 1, shown = 1, raf = 0;

  function build(){
    if (host) return;
    host = document.createElement("div");
    host.id = "sensored-host";
    host.style.cssText = "all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;";
    const root = host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = `
      .veil{ position:fixed; inset:0; pointer-events:none;
        display:flex; align-items:center; justify-content:center;
        opacity:0; transition:none; }
      .word{ font-family:"Helvetica Neue",Helvetica,Arial,system-ui,sans-serif;
        font-weight:800; letter-spacing:-.04em; line-height:.9;
        font-size:min(11vw,84px); white-space:nowrap; user-select:none;
        background:#ffd2a6; color:#3a3027; padding:.10em .22em .16em; border-radius:.16em;
        box-shadow:0 1px 0 rgba(0,0,0,.18), 0 18px 60px -28px rgba(0,0,0,.7); }
      .word .dot{ color:#3a3027; opacity:.4; }
      .word .red{ color:#ff2a25; animation:breathe 2.1s ease-in-out infinite; }
      @keyframes breathe{ 0%,100%{opacity:.42} 50%{opacity:1} }
      @media (prefers-reduced-motion:reduce){ .word .red{ animation:none;opacity:1 } }
    `;
    overlay = document.createElement("div");
    overlay.className = "veil";
    ember = document.createElement("div");
    ember.className = "word";
    ember.innerHTML = '<span>senso</span><span class="dot">·</span><span class="red">red</span>';
    overlay.appendChild(ember);
    root.appendChild(style); root.appendChild(overlay);
    (document.documentElement || document.body).appendChild(host);
  }
  function destroy(){
    if (raf) cancelAnimationFrame(raf), raf = 0;
    if (host && host.parentNode) host.parentNode.removeChild(host);
    host = overlay = ember = null;
  }

  function loop(){
    if (!active){ raf = 0; return; }
    shown += (target - shown) * 0.18;                 // ease toward the pushed life
    const v = clamp(shown, 0, 1);
    if (reduce){
      overlay.style.backdropFilter = overlay.style.webkitBackdropFilter =
        `saturate(${(0.3 + v*0.7).toFixed(3)}) brightness(${(0.45 + v*0.55).toFixed(3)})`;
    } else {
      const blur = ((1 - v) * 7).toFixed(2);
      overlay.style.backdropFilter = overlay.style.webkitBackdropFilter =
        `blur(${blur}px) saturate(${(0.25 + v*0.75).toFixed(3)}) brightness(${(0.45 + v*0.55).toFixed(3)})`;
    }
    overlay.style.background = `rgba(16,21,15,${((1 - v) * 0.9).toFixed(3)})`;
    overlay.style.opacity = "1";
    ember.style.opacity = (0.12 + Math.pow(v, 0.7) * 0.88).toFixed(3);  // the ember never fully dies
    raf = requestAnimationFrame(loop);
  }
  function run(){ build(); if (!raf) raf = requestAnimationFrame(loop); }

  function setActive(on){
    if (on === active) return;
    active = on;
    if (on) run(); else destroy();
  }

  chrome.runtime.onMessage.addListener((m) => {
    if (!m || m.type !== "paint") return;
    target = (typeof m.life === "number") ? m.life : 1;
    setActive(!!m.active);
  });

  // ask the worker for the current state on load (covers tabs opened mid-session)
  chrome.runtime.sendMessage({ type: "content:hello" }, (resp) => {
    if (chrome.runtime.lastError || !resp) return;
    target = shown = (typeof resp.life === "number") ? resp.life : 1;
    setActive(!!resp.active);
  });
})();
