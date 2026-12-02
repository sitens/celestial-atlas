// ===================== 21_moontex.js — painted surface textures for moons and Pluto (stylised, not photographs) =====================
// Real photos exist for these worlds, but they are not bundled; these canvases give each one a recognisable character
// (Io's volcano spots, Europa's cracked ice, Callisto's craters, Titan's haze, Enceladus' stripes, Triton's dimples, Pluto's heart).
function _prng(seed) { let a = 0; for (const c of seed) a = (a * 31 + c.charCodeAt(0)) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function moonCanvasTexture(id) {
  const big = ['Io', 'Europa', 'Ganymede', 'Callisto', 'Titan', 'Triton', 'Pluto', 'Enceladus'].includes(id), W = big ? 1024 : 512, H = W / 2, R = _prng(id);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), base = BODY[id].color;
  const wrap = (x, r, fn) => { fn(x); if (x < r) fn(x + W); if (x > W - r) fn(x - W); };   // keep features seamless across the u=0/1 seam
  const blob = (x, y, rx, ry, col, a) => wrap(x, rx, xx => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.ellipse(xx, y, rx, ry, 0, 0, 7); g.fill(); });
  const crater = (x, y, r, dark = 0.3) => wrap(x, r, xx => { g.globalAlpha = dark; g.fillStyle = '#000'; g.beginPath(); g.arc(xx, y, r, 0, 7); g.fill(); g.globalAlpha = dark * 0.9; g.fillStyle = '#fff'; g.beginPath(); g.arc(xx - r * 0.25, y - r * 0.25, r * 0.78, 0, 7); g.fill(); g.globalAlpha = dark * 0.7; g.fillStyle = '#000'; g.beginPath(); g.arc(xx + r * 0.1, y + r * 0.1, r * 0.62, 0, 7); g.fill(); });
  const crack = (col, a, w, n, len) => { g.strokeStyle = col; g.lineCap = 'round'; for (let i = 0; i < n; i++) { let x = R() * W, y = R() * H, ang = R() * 6.28; g.globalAlpha = a * (0.5 + R() * 0.5); g.lineWidth = w * (0.6 + R()); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < len; k++) { ang += (R() - 0.5) * 0.7; x += Math.cos(ang) * W / 60; y += Math.sin(ang) * W / 60; g.lineTo(x, y); } g.stroke(); } };
  const speckle = (n, a) => { for (let i = 0; i < n; i++) { g.globalAlpha = a * R(); g.fillStyle = R() < 0.5 ? '#000' : '#fff'; g.fillRect(R() * W, R() * H, 1 + R() * 2, 1 + R() * 2); } };
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  if (id === 'Io') {
    g.fillStyle = '#e9d56b'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) blob(R() * W, R() * H, 20 + R() * 70, 12 + R() * 40, ['#f4ecb0', '#d9a43a', '#c2562b'][i % 3], 0.35);
    for (let i = 0; i < 28; i++) { const x = R() * W, y = H * (0.12 + R() * 0.76); blob(x, y, 26 + R() * 18, 18 + R() * 12, '#d8532a', 0.45); blob(x, y, 10 + R() * 8, 7 + R() * 5, '#2a1c14', 0.95); }
    speckle(900, 0.25);
  } else if (id === 'Europa') {
    g.fillStyle = '#ebe4d6'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) blob(R() * W, R() * H, 30 + R() * 90, 20 + R() * 40, '#b98a5e', 0.18);
    crack('#9a5a38', 0.55, 2.2, 70, 26); crack('#c9a47e', 0.4, 4, 24, 20); speckle(500, 0.12);
  } else if (id === 'Ganymede') {
    g.fillStyle = '#9b9183'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 18; i++) blob(R() * W, R() * H, 50 + R() * 110, 30 + R() * 60, '#4f473d', 0.55);
    for (let i = 0; i < 16; i++) blob(R() * W, R() * H, 40 + R() * 80, 20 + R() * 40, '#cfc6b6', 0.4);
    crack('#e6dfd0', 0.3, 1.6, 50, 22); for (let i = 0; i < 70; i++) crater(R() * W, R() * H, 3 + R() * 9, 0.28); for (let i = 0; i < 8; i++) blob(R() * W, R() * H, 6, 6, '#fff', 0.8);
  } else if (id === 'Callisto') {
    g.fillStyle = '#6c6359'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 20; i++) blob(R() * W, R() * H, 40 + R() * 90, 25 + R() * 50, '#4a423a', 0.4);
    for (let i = 0; i < 260; i++) crater(R() * W, R() * H, 2 + Math.pow(R(), 3) * 18, 0.4); for (let i = 0; i < 40; i++) blob(R() * W, R() * H, 3, 3, '#f1ece2', 0.85);
    const vx = W * 0.3, vy = H * 0.45; for (let k = 1; k < 6; k++) { g.globalAlpha = 0.25; g.strokeStyle = '#d8d0c4'; g.lineWidth = 2; g.beginPath(); g.arc(vx, vy, k * 20, 0, 7); g.stroke(); }  // Valhalla-style rings
  } else if (id === 'Titan') {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#c98a3c'); gr.addColorStop(0.5, '#e9aa55'); gr.addColorStop(1, '#c58538'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) blob(R() * W, H * (0.1 + R() * 0.8), 80 + R() * 200, 6 + R() * 14, R() < 0.5 ? '#f3c27a' : '#b87a30', 0.18);
  } else if (id === 'Enceladus') {
    g.fillStyle = '#f6fafc'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 30; i++) blob(R() * W, R() * H, 30 + R() * 70, 20 + R() * 30, '#dce9f2', 0.4);
    for (let i = 0; i < 5; i++) { g.globalAlpha = 0.75; g.strokeStyle = '#6aa8d6'; g.lineWidth = 3.5; g.beginPath(); const y0 = H * (0.82 + i * 0.03); g.moveTo(0, y0); for (let x = 0; x <= W; x += 16) g.lineTo(x, y0 + Math.sin(x / 40 + i) * 6); g.stroke(); }
    for (let i = 0; i < 40; i++) crater(R() * W, R() * H * 0.8, 2 + R() * 9, 0.14);
  } else if (id === 'Triton') {
    g.fillStyle = '#d7c4bb'; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.9; g.fillStyle = '#f4e9e6'; g.fillRect(0, 0, W, H * 0.22);
    for (let i = 0; i < 150; i++) blob(R() * W, H * (0.25 + R() * 0.7), 6 + R() * 12, 5 + R() * 9, '#9b8277', 0.35);
    for (let i = 0; i < 12; i++) blob(R() * W, H * (0.4 + R() * 0.5), 18, 4, '#3a3033', 0.55);
  } else if (id === 'Pluto') {
    g.fillStyle = '#b79c85'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 24; i++) blob(R() * W, R() * H, 30 + R() * 80, 20 + R() * 40, i % 2 ? '#7d5f4b' : '#d8c3ac', 0.35);
    blob(W * 0.08, H * 0.58, 40, 70, '#4a3328', 0.7);                           // dark "whale" on the far side
    const hx = W * 0.5, hy = H * 0.5; g.globalAlpha = 0.95; g.fillStyle = '#f3e6d4'; // the bright heart (Tombaugh Regio)
    g.beginPath(); g.moveTo(hx, hy + 58); g.bezierCurveTo(hx - 105, hy - 12, hx - 48, hy - 78, hx, hy - 24); g.bezierCurveTo(hx + 48, hy - 78, hx + 105, hy - 12, hx, hy + 58); g.fill();
    speckle(300, 0.1);
  } else {
    // small airless moons: grey cratered lumps (Phobos, Deimos, Mimas, Dione, Ariel, ...)
    for (let i = 0; i < 14; i++) blob(R() * W, R() * H, 30 + R() * 80, 20 + R() * 40, R() < 0.5 ? '#000' : '#fff', 0.1);
    const n = id === 'Mimas' ? 120 : 160; for (let i = 0; i < n; i++) crater(R() * W, R() * H, 2 + Math.pow(R(), 2.5) * (id === 'Mimas' ? 22 : 14), 0.32);
    if (id === 'Mimas') crater(W * 0.25, H * 0.5, 38, 0.5);                        // Herschel crater
    speckle(300, 0.15);
  }
  const dim = { Io: 0.34, Europa: 0.38, Enceladus: 0.34, Triton: 0.2, Titan: 0.1, Pluto: 0.1 }[id];   // very bright worlds: keep detail from blowing out in the Sun's light
  if (dim) { g.globalAlpha = dim; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}
function moonTexKey(id) { const k = 'proc:' + id; if (!_tex[k]) _tex[k] = moonCanvasTexture(id); return k; }
