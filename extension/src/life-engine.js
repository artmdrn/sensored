"use strict";
/* ╭───────────────────────────────────────────────────────────────────────────╮
   │  LIFE ENGINE — the exact module from the web piece (sensored/index.html),   │
   │  lifted unchanged in spirit. It knows nothing of sensors or DOM beyond two  │
   │  injected functions: source() returns summed sensory energy, onRender()     │
   │  paints `life` onto a surface. One loop owns decay + input-summing + the     │
   │  eased visual write. Here the "surface" is every tab you're browsing.        │
   ╰───────────────────────────────────────────────────────────────────────────╯ */
globalThis.createLifeEngine = function createLifeEngine(overrides){
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  let life = 1, vlife = 1, raf = 0, last = 0;
  let energyOf = () => 0, render = () => {};
  const cfg = Object.assign({
    decayPerSec: 0.063,  // passive stillness → near-dark in ~15s (1 → ~0.05)
    riseGain:    2.6,    // deliberate sound/motion pegs to 1 and holds
    smooth:      9       // eased visual life; never snaps frame-to-frame
  }, overrides || {});

  function tick(now){
    const dt = Math.min(0.05, (now - last) / 1000) || 0; last = now;
    const energy = energyOf();                                   // 0..~3 summed
    life  = clamp(life + (energy * cfg.riseGain - cfg.decayPerSec) * dt, 0, 1);
    vlife += (life - vlife) * Math.min(1, dt * cfg.smooth);      // smoothed for the eye
    render(vlife, life, energy);
    raf = requestAnimationFrame(tick);
  }
  return {
    source(fn){ energyOf = fn; },
    onRender(fn){ render = fn; },
    start(){ if(raf) return; life = vlife = 1; last = performance.now(); raf = requestAnimationFrame(tick); },
    stop(){ if(raf) cancelAnimationFrame(raf); raf = 0; },
    get life(){ return life; },
    get vlife(){ return vlife; }
  };
};
