// ===================== 39_galperf.js — adaptive star thinning for weak GPUs in the Galaxy view =====================
// The Milky Way / Gaia star clouds are huge additive point sprites. When the frame rate stays low even at the lowest render
// resolution, draw a random subset (1/2, then ~1/4). Stars are shuffled once so a prefix of the buffer is a uniform sample.
// Recovers automatically when the GPU keeps up again. Called from the adaptive block in 60_main.js.
const GALQ = { tier: 0, lock: 0 }, GALQ_FRAC = [1, 0.5, 0.28];
function galQItems() { return [galPoints, FAR.gaia, FAR.gaia100, FAR.ob, FAR.dust].filter(Boolean); }
function galQShuffle(p) {
  if (p.userData.shuf) return;
  const g = p.geometry, n = g.getAttribute('position').count, idx = new Uint32Array(n), R = _prng('galaxy-thin');
  for (let i = 0; i < n; i++) idx[i] = i;
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
  for (const k in g.attributes) {
    const a = g.attributes[k], s = a.itemSize, dst = a.array, src = dst.slice();
    for (let i = 0; i < n; i++) { const j = idx[i] * s; for (let c = 0; c < s; c++) dst[i * s + c] = src[j + c]; }
    a.needsUpdate = true;
  }
  p.userData.shuf = true; p.userData.n = n;
}
function galQuality(t) {
  GALQ.tier = t;
  for (const p of galQItems()) { if (t > 0) galQShuffle(p); p.geometry.setDrawRange(0, t > 0 ? Math.ceil(p.userData.n * GALQ_FRAC[t]) : Infinity); }
}
function galAdapt(now, fps, dpr, dprFloor, dprTarget) {
  if (GALQ.tier > 0) galQuality(GALQ.tier);                                    // newly built clouds (Gaia loads lazily) get thinned too
  if (now < GALQ.lock) return;
  if (fps < 24 && dpr <= dprFloor * 1.05 && GALQ.tier < 2) { galQuality(GALQ.tier + 1); GALQ.lock = now + 8000; }
  else if (fps > 56 && dpr >= dprTarget * 0.97 && GALQ.tier > 0) { galQuality(GALQ.tier - 1); GALQ.lock = now + 20000; }
}
window.__galq = () => GALQ.tier; window.__galqSet = galQuality;   // test hooks
