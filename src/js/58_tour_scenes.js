// ===================== 58_tour_scenes.js — framing, motion scripts and on-screen markers for the tour chapters =====================
// 57_tour.js decides WHAT each chapter is; this file decides how it is framed and how it moves.
const TS = { t: 0, marks: [], yaw0: 0, stage: '' };
const tourAspect = () => innerWidth / innerHeight;
const tourDrift = rate => (TOUR.reduced ? 0 : rate);
// distance multiplier for scenes composed for a landscape screen: portrait screens must stand further back
const tourBack = (k = 0.9) => Math.max(1, k / tourAspect());
const tourTanV = () => Math.tan(camera.fov * Math.PI / 360);
function tourKey(keys, t) { // piecewise-linear [time, value] with eased segments
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [a, x] = keys[i - 1], [b, y] = keys[i], k = (t - a) / (b - a); return x + (y - x) * k * k * (3 - 2 * k); }
  return keys[keys.length - 1][1];
}
// choose the viewing direction, target and distance that spread the points widest while keeping all of them centred on screen
function tourFit(points, margin = 1.35) {
  const portrait = tourAspect() < 1, tv = tourTanV() * (portrait ? 0.36 : 0.46), th = tourTanV() * tourAspect() * (portrait ? 0.62 : 0.72);
  let best = null;
  for (let p = 0.3; p <= 1.2; p += 0.15) for (let y = 0; y < 6.28; y += 0.1) {
    const r = new THREE.Vector3(Math.cos(y), 0, -Math.sin(y)), u = new THREE.Vector3(-Math.sin(p) * Math.sin(y), Math.cos(p), -Math.sin(p) * Math.cos(y)), f = new THREE.Vector3(Math.cos(p) * Math.sin(y), Math.sin(p), Math.cos(p) * Math.cos(y));
    const c = new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());
    const need = () => Math.max(...points.map(v => { const q = v.clone().sub(c); return q.dot(f) + margin * Math.max(Math.abs(q.dot(r)) / th, Math.abs(q.dot(u)) / tv); }));
    const screen = d => points.map(v => { const q = v.clone().sub(c), z = d - q.dot(f); return [q.dot(r) / z, q.dot(u) / z]; });
    let dist = need();
    for (let pass = 0; pass < 12; pass++) { // slide the target until the projected group is centred, then refit the distance
      const xy = screen(dist), mid = k => (Math.max(...xy.map(a => a[k])) + Math.min(...xy.map(a => a[k]))) / 2;
      c.addScaledVector(r, mid(0) * dist * 0.5).addScaledVector(u, mid(1) * dist * 0.5); dist = need();
    }
    const xy = screen(dist); let score = 1;
    for (let i = 0; i < xy.length; i++) for (let j = i + 1; j < xy.length; j++) score *= Math.hypot((xy[i][0] - xy[j][0]) / th, (xy[i][1] - xy[j][1]) / tv);
    if (!best || score > best.score) best = { score, yaw: y, pitch: p, dist, center: c, up: u };
  }
  best.center.addScaledVector(best.up, -(portrait ? 0.07 : 0.17) * tourTanV() * best.dist); // lift the group clear of the caption
  return best;
}
// place cameras instantly: the chapter change happens behind a fade, so nothing sweeps across the screen
function tourCam(o) { CAM.tween = null; CAM.from = null; CAM.blend = 1; CAM.focus = o.focus; CAM.offset = o.offset || [0, 0, 0]; CAM.yaw = o.yaw; CAM.pitch = o.pitch; CAM.dist = o.dist; }
function tourGal(o) { GV.tween = null; GV.follow = false; Object.assign(GV, o); syncGalUI(); }
function tourClock() { // each chapter starts from the visitor's own moment; one chapter's fast clock must not leak into the next
  const q = TOUR.snapshot; Object.assign(S.tg, q.S.tg); S.t = q.S.live ? Date.now() : q.S.t; S.live = false; S.playing = false; S.speed = 1; S.dir = 1; ST = computeState(S.t);
}
function tourPlayClock(speed) { S.live = false; S.playing = true; S.speed = speed; S.dir = 1; syncPlayUI(); }
function tourPathWindow(span) { // show only the Sun's recent past and near future; the full ±650 Myr path reads as a tangle
  if (!galPath) return;
  if (!span) { galPath.geometry.setDrawRange(0, Infinity); galDots.geometry.setDrawRange(0, Infinity); return; }
  const t = sunOrbit().t; let a = 0, b = t.length - 1; while (a < b && t[a] < GV.gt - span) a++; while (b > a && t[b] > GV.gt + span) b--;
  galPath.geometry.setDrawRange(a, b - a + 1); galDots.geometry.setDrawRange(Math.ceil(a / 8), Math.max(0, Math.floor(b / 8) - Math.ceil(a / 8) + 1));
}
function tourStage(text) { if (text === TS.stage) return; TS.stage = text; const el = $('tourStage'); el.textContent = text; el.style.display = text ? 'block' : 'none'; }
function tourSceneReset() {
  TS.t = 0; TS.stacked = false; tourStage(''); tourPathWindow(0); document.body.classList.remove('tour-rings', 'tour-marksonly'); if (typeof MG !== 'undefined') MG.auto = true;
  const box = $('tourMarks'); if (box) box.innerHTML = ''; TS.marks = [];
}

// hand the controls back: a speed the dock can display, a freshly drawn timeline, no leftover messages
function tourHandOver() {
  S.speed = SPEEDS.reduce((best, s) => (Math.abs(Math.log(s[1] / S.speed)) < Math.abs(Math.log(best / S.speed)) ? s[1] : best), SPEEDS[0][1]);
  $('toast').style.display = 'none'; spdMode = ''; syncPlayUI(); requestAnimationFrame(() => { TL.lastKey = null; });
}
// once the visitor moves to another view, the chapter's markers, legend and display tweaks no longer apply
function tourLeaveScene() {
  tourSceneReset(); Object.assign(S.tg, TOUR.snapshot.S.tg); TOUR.chapter = null; $('tourLegend').style.display = 'none';
}

// ---- marker overlay: a ring and a name on the things the narration talks about
function tourPaint() {
  const box = $('tourMarks'); if (!box) return;
  if (TOUR.active && TOUR.state === 'exploring' && TOUR.chapter && S.view !== TS.view) tourLeaveScene();
  const c = TOUR.active ? TOUR.chapter : null, list = c && c.marks && TOUR.state !== 'entering' ? c.marks() : null;
  if (!list) { if (box.childElementCount) { box.innerHTML = ''; TS.marks = []; } return; }
  const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight, pts = [];
  while (TS.marks.length < list.length) { const el = document.createElement('div'); el.innerHTML = '<i></i><span></span>'; box.appendChild(el); TS.marks.push(el); }
  TS.marks.forEach((el, i) => {
    const m = list[i]; if (!m) { el.style.display = 'none'; return; }
    const v = m.pos.clone().project(m.cam), front = m.pos.clone().applyMatrix4(m.cam.matrixWorldInverse).z < 0, x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
    el.className = 'tmark' + (m.line ? ' bare' : '') + (m.below ? ' below' : ''); el.style.display = front && x > 0 && x < w && y > 0 && y < h ? 'block' : 'none';
    el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; el.style.setProperty('--marker', m.color);
    const s = el.lastChild; if (s.textContent !== m.name) s.textContent = m.name; pts.push([x, y]);
  });
}
function tourFrame(dt) {
  if (!TOUR.active || TOUR.state !== 'playing' || !TOUR.chapter || !TOUR.chapter.tick) return;
  TS.t += dt; TOUR.chapter.tick(dt, TS.t);
}

// ---- chapter 4: the sky is only interesting once it is dark, so move the clock to this evening
function tourSunAlt(ms) { const date = new Date(ms), obs = new Astronomy.Observer(S.loc.lat, S.loc.lon, S.loc.elev || 0), eq = Astronomy.Equator('Sun', date, obs, true, true); return Astronomy.Horizon(date, obs, eq.ra, eq.dec, 'normal').altitude; }
function tourMoonAlt(ms) { const date = new Date(ms), obs = new Astronomy.Observer(S.loc.lat, S.loc.lon, S.loc.elev || 0), eq = Astronomy.Equator('Moon', date, obs, true, true); return Astronomy.Horizon(date, obs, eq.ra, eq.dec, 'normal').altitude; }
function tourEvening(ms) { // first dark hour in the next two days, preferably with the Moon in view; polar summer keeps the visitor's moment
  let dark = null; for (let k = 0; k <= 192; k++) { const t = ms + k * 900000; if (tourSunAlt(t) >= -10) continue; if (dark == null) dark = t; const m = tourMoonAlt(t); if (m > 18 && m < 45) return clampTime(t); }
  return clampTime(dark == null ? ms : dark);
}
function tourAimSky() {
  const i = SKY.info || {}, moon = i.moonDir && i.moonAlt > 5 && i.moonAlt < 55 ? dirToAzAlt(i.moonDir) : null, portrait = tourAspect() < 1;
  // the Moon sits above and to the right of centre, clear of the caption
  SKY.az = moon ? (moon.az - (portrait ? 8 : 22) + 360) % 360 : (S.loc.lat >= 0 ? 180 : 0); SKY.alt = moon ? clamp(moon.alt - 16, 8, 30) : 22; SKY.fov = portrait ? 90 : 78; syncFov();
}

// ---- chapter 5: Earth and Moon at true distance, side by side (stacked on portrait screens)
function tourMoonVec() { return v3.sub(worldPos('Moon', ST), worldPos('Earth', ST)); }
function tourEarthMoon() {
  const m = tourMoonVec(), portrait = tourAspect() < 1, flat = Math.hypot(m[0], m[2]), sun = v3.norm(v3.mul(ST.pos.Earth, -1));
  const pitch = portrait ? 0.95 : 0.3; let yaw = portrait ? Math.atan2(-m[0], -m[2]) : Math.atan2(-m[2], m[0]);
  if (Math.sin(yaw) * sun[0] + Math.cos(yaw) * sun[2] < 0) yaw += Math.PI; // stand on the sunlit side
  const dist = portrait ? flat * 0.5 * Math.sin(pitch) / (tourTanV() * 0.26) : flat * 0.5 / (tourTanV() * tourAspect() * 0.52);
  tourCam({ focus: 'Earth', offset: v3.mul(m, 0.5), yaw, pitch, dist });
}
function tourEarthMoonMarks() {
  const e = OB.Earth.pos, m = OB.Moon.pos, km = v3.len(v3.sub(ST.pos.Moon, ST.pos.Earth));
  return [{ pos: e, cam: camera, name: 'Earth', color: '#6ad1ff' }, { pos: m, cam: camera, name: 'Moon', color: '#e6e6e6' },
  { pos: e.clone().lerp(m, 0.5), cam: camera, name: `${Math.round(km / 1000) * 1000 >= 1000 ? (Math.round(km / 1000) * 1000).toLocaleString('en-US') : Math.round(km)} km · about ${Math.round(km / 12742)} Earths side by side`, color: '#ffd397', line: true, below: true }];
}

// ---- chapter 6: the whole Galilean system on screen (moon orbits are drawn compact when seen from far away)
function tourJupiter() {
  const sys = moonSystem('Jupiter'), tanH = tourTanV() * tourAspect();
  const sm = d => { const k = clamp((d - sys.full * 1.7) / (sys.full * 3.8), 0, 1); return 1 - k * k * (3 - 2 * k); };
  let d = sys.full * 2; for (let i = 0; i < 30; i++) d = (d + sys.full * (sys.compact + (1 - sys.compact) * sm(d)) * 1.3 / tanH) / 2;
  const lv = litView('Jupiter', 0.5);
  tourCam({ focus: 'Jupiter', yaw: lv.yaw, pitch: 0.42, dist: Math.max(d, rVis('Jupiter') * 12) });
}
const tourJupiterMarks = () => [['Io', '#ffe36e'], ['Europa', '#cfe8ff'], ['Ganymede', '#c9b8a6'], ['Callisto', '#9fb0cf']].map(([id, color], i) => ({ pos: OB[id].pos, cam: camera, name: id, color, below: i % 2 === 1 }));

// ---- chapter 7: the Milky Way with a short, readable stretch of the Sun's path
function tourMilkyWay() {
  const dist = Math.max(40, 17 / (tourTanV() * tourAspect() * 0.95));
  tourGal({ art: false, drift: false, gt: 0, yaw: 0.55, pitch: 1.05, dist, tx: 0, ty: 0, tz: 0, scaleName: 'mw', speed: 3, playing: true });
}
const tourSunMarks = () => [{ pos: galPoint(GV.gt), cam: galCam, name: 'Sun now', color: '#ffe9a8' },
{ pos: galPoint(GV.gt - 70), cam: galCam, name: 'Where the Sun has been', color: '#6ad1ff', below: true },
{ pos: galPoint(GV.gt + 70), cam: galCam, name: 'Where it is going', color: '#ffb454' }];

// ---- chapter 8: the three big galaxies of the Local Group, centred, with room around them
const tourGalaxyPos = name => (name === 'Milky Way' ? new THREE.Vector3() : FAR.items.find(i => i.o.n.startsWith(name)).pos);
function tourNeighbours() {
  buildFar(); S.tg.bloom = false; const fit = tourFit(['Milky Way', 'Andromeda', 'Triangulum'].map(tourGalaxyPos), 1.7);
  TS.yaw0 = fit.yaw;
  tourGal({ art: false, drift: false, playing: false, yaw: fit.yaw, pitch: fit.pitch, dist: fit.dist, tx: fit.center.x, ty: fit.center.y, tz: fit.center.z, scaleName: 'lg' });
}
const tourNeighbourMarks = () => [['Milky Way', 'Milky Way · home', '#cfe0ff'], ['Andromeda', 'Andromeda', '#ffe2b8'], ['Triangulum', 'Triangulum', '#9fd0ff']].map(([id, name, color], i) => ({ pos: tourGalaxyPos(id), cam: galCam, name, color, below: i === 0 }));

// ---- chapter 9: the collision as a directed sequence (time, closeness and angle are scripted)
function tourCollisionTick(dt, t) {
  if (!MG.ready || !MG.ev || !MG.frame) { TS.t = 0; TS.stacked = false; tourStage('Preparing the galaxy simulation…'); return; }
  const { first: a, second: b, merged: m } = MG.ev;
  GV.mt = clamp(tourKey([[0, a - 1100], [8, a - 250], [14, a + 100], [20, a + 800], [25, b - 100], [30, m + 200], [36, m + 1800]], t), 0, GV.mtMax);
  GV.playing = false; GV.tween = null; MG.auto = false;
  const F = MG.frame, zoom = tourKey([[0, 0.86], [8, 0.76], [14, 0.72], [20, 0.9], [25, 0.72], [30, 0.62], [36, 0.95]], t), k = t < 0.2 ? 1 : 1 - Math.exp(-dt / 0.6);
  const portrait = tourAspect() < 1, dist = Math.max(130, F.dist * zoom) * tourBack(0.75);
  if (portrait && !TS.stacked) { TS.stacked = true; const [c1, c2] = mgCenters(MG.st.k); TS.yaw0 = Math.atan2(c1.x - c2.x, c1.z - c2.z); } // stack the pair vertically
  GV.tx += (F.cx - GV.tx) * k; GV.ty += (F.cy - GV.ty) * k; GV.tz += (F.cz - GV.tz) * k; GV.dist *= Math.pow(dist / GV.dist, k);
  GV.yaw = TS.yaw0 + tourDrift(portrait ? 0.02 : 0.055) * t; GV.pitch = portrait ? 0.95 : TOUR.reduced ? 0.5 : tourKey([[0, 0.3], [14, 0.85], [22, 0.35], [30, 0.6], [36, 0.45]], t);
  const when = GV.mt < 50 ? 'Today' : `${(GV.mt / 1000).toFixed(1)} billion years from now`;
  const what = GV.mt < a - 150 ? 'Falling together' : GV.mt < a + 300 ? 'First close pass' : GV.mt < b - 300 ? 'Long tails of stars' : GV.mt < m ? 'They come back' : 'One giant galaxy';
  tourStage(`${what} · ${when}`);
}

// ---- chapter 10: the Sun's life, paced so every stage visibly changes
function tourSunTick(dt, t) {
  LIFE.playing = false; LIFE.tween = null;
  LIFE.u = tourKey([[0, 0.17], [3, 0.17], [8, 0.40], [13, 0.581], [18, 0.64], [21, 0.70], [25, 0.80], [29, 0.845], [34, 0.94]], t);
  LIFE.dist = tourKey([[0, 3.4], [8, 3.8], [13, 4.6], [18, 5], [21, 4], [25, 5.5], [29, 10], [34, 3]], t) * tourBack(0.8);
  LIFE.yaw += tourDrift(0.07) * dt; LIFE.pitch = TOUR.reduced ? 0.7 : tourKey([[0, 0.45], [18, 0.85], [29, 0.6], [34, 0.5]], t);
  const u = LIFE.u, what = u < 0.19 ? 'The Sun today' : u < 0.45 ? 'Brighter and hotter: Earth’s oceans boil away' : u < 0.66 ? 'Red giant: the Sun swallows the inner planets' : u < 0.74 ? 'Smaller again, burning helium' : u < 0.81 ? 'Swelling one last time' : u < 0.87 ? 'Outer layers drift away: a planetary nebula' : 'White dwarf: a tiny, cooling ember';
  const gyr = lifeState(u).t; tourStage(`${what}${gyr > 0.05 ? ` · ${gyr.toFixed(1)} billion years from now` : ''}`);
}
