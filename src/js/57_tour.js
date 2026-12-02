// ===================== 57_tour.js — declarative, interruptible planetarium chapters =====================
const TOUR = { active: false, state: 'idle', index: 0, token: 0, snapshot: null, chapter: null, wait: null, visited: new Set(), reduced: matchMedia('(prefers-reduced-motion: reduce)').matches };
const TOUR_CHAPTERS = [
  { id: 'welcome', title: 'Welcome, space explorer!', eyebrow: 'Your planetarium, at your pace', text: 'This is your Universe to explore. Drag to look around, scroll or pinch to move closer, and choose Explore here whenever you want to take control. We will start at your own sky, visit Earth and its Moon, travel past the planets, and finish among the galaxies. You can pause, replay, or pick a chapter at any time.', action: 'Start exploring', setup: () => { tourSystem(); tourCam({ focus: 'Sun', yaw: 0.55, pitch: 0.42, dist: 175 * tourBack() }); }, tick: dt => { CAM.yaw += tourDrift(0.035) * dt; } },
  { id: 'place-time', title: 'Your place. Your moment.', eyebrow: 'Every sky begins somewhere', text: 'Choose your town or any place on Earth. The orange marker shows where you are, and the clock tells the time there. You can travel to a birthday, a historic eclipse, or far into the future. Move the timeline slowly to see what changes, and share your exact view with a friend.', action: 'Explore time and place', legend: [['#ffb454', 'Orange marker', 'Your chosen place on Earth'], ['#6ad1ff', 'Blue edge', 'Daylight on our planet'], ['#ffffff', 'Tiny lights', 'City lights on the night side']], setup: () => { tourSystem(); selectBody('Earth'); updateScene(ST, worldPos('Earth', ST)); const up = OB.Earth.up || [0, 0, 1]; tourCam({ focus: 'Earth', yaw: Math.atan2(up[0], up[2]), pitch: Math.asin(clamp(up[1], -1, 1)) * 0.8, dist: rVis('Earth') * 4.2 * tourBack(0.8) }); tourPlayClock(600); }, tick: dt => { CAM.yaw += tourDrift(0.012) * dt; } },
  { id: 'solar-system', title: 'Meet our Solar System', eyebrow: 'A family of worlds, moving together', text: 'The Sun sits near the middle, and the planets travel around it. Their paths are tilted by small amounts, so this is a three-dimensional family—not a flat disk. The colored rings show where each planet travels. Choose any world to visit it, or play time slowly to watch the smaller worlds move around the Sun.', action: 'Explore the Solar System', legend: [['#ffb454', 'Sun', 'Our star and the center of this view'], ['#6ad1ff', 'Colored rings', 'Each planet’s path around the Sun'], ['#ffffff', 'Small worlds', 'Planets are enlarged so you can find them']], setup: () => { tourSystem(); S.tg.trails = false; S.tg.orbits = true; tourCam({ focus: 'Sun', yaw: 0.72, pitch: 0.22, dist: 120 * tourBack() }); tourPlayClock(172800); }, tick: (dt, t) => { CAM.yaw += tourDrift(0.07) * dt; if (!TOUR.reduced) CAM.pitch = 0.45 - 0.23 * Math.cos(t * 0.22); } },
  { id: 'earth-sky', title: 'Look up from your own backyard', eyebrow: 'Your place changes what you see', text: 'This is the sky above your chosen place, at the moment on the clock. The Sun and Moon move across the sky as Earth turns. Drag slowly to look around, or use the Sun and Moon buttons to find them. The stars are far beyond the planets, and the constellations help us remember their patterns.', action: 'Explore my sky', legend: [['#ffd27a', 'Sun and Moon', 'Use the aim buttons to find them'], ['#a9c4ff', 'Stars', 'Distant suns in the night sky'], ['#6fa8ff', 'Constellations', 'Patterns we use to remember the stars']], setup: () => { setHelix(false, { noFly: true }); S.t = tourEvening(S.t); ST = computeState(S.t); S.tg.constellations = true; S.tg.labels = true; SKY.aimed = true; setView('sky', { tour: true }); SKY.needAim = false; updateSky(ST); tourAimSky(); tourPlayClock(60); }, tick: dt => { SKY.az = (SKY.az + tourDrift(0.25) * dt) % 360; } },
  { id: 'eclipses-weather', title: 'When shadows put on a show', eyebrow: 'Earth, Moon, and eclipses', text: 'The Moon travels around Earth, and sometimes their shadows line up. The Moon can shade part of Earth, or Earth can shade the Moon. Here, the two worlds are shown at their real distance. Use the eclipse finder to jump to an alignment, then watch the shadow move. Weather and clouds come from real data, not guesses.', action: 'Explore Earth and Moon', closeups: [['Earth up close', 'Earth'], ['Moon up close', 'Moon']], legend: [['#6ad1ff', 'Earth', 'Our home, with clouds and oceans'], ['#d8d8d8', 'Moon', 'Earth’s companion, about 30 Earth-widths away'], ['#ffb454', 'Orange marker', 'Your chosen place on Earth']], noPlanetOrbits: true, setup: () => { document.body.classList.add('tour-marksonly'); setHelix(false, { noFly: true }); setView('earthmoon', { noFly: true, tour: true }); setScale(true); S.tg.orbits = true; S.tg.moons = true; tourEarthMoon(); tourPlayClock(900); }, tick: () => { CAM.offset = v3.mul(tourMoonVec(), 0.5); }, marks: () => tourEarthMoonMarks() },
  { id: 'worlds', title: 'Jupiter and its dancing moons', eyebrow: 'A small system inside a bigger one', text: 'Jupiter has a family of moons. The four bright ones are Io, Europa, Ganymede, and Callisto. Watch them travel slowly around the giant planet. Sometimes a moon blocks sunlight and makes a small shadow on Jupiter. Choose another world whenever you want to compare rings, moons, colors, and days.', action: 'Explore Jupiter', closeups: [['Jupiter up close', 'Jupiter'], ['Io up close', 'Io'], ['Europa up close', 'Europa'], ['Ganymede up close', 'Ganymede'], ['Callisto up close', 'Callisto']], legend: [['#e8c79c', 'Jupiter', 'The largest planet in our Solar System'], ['#ffffff', 'Four bright moons', 'Io, Europa, Ganymede, and Callisto'], ['#8b97ae', 'Thin rings', 'The moons’ paths around Jupiter']], noPlanetOrbits: true, setup: () => { document.body.classList.add('tour-marksonly'); tourSystem(); setView('planet', { noFly: true, tour: true }); S.tg.orbits = true; S.tg.moons = true; selectBody('Jupiter'); tourJupiter(); tourPlayClock(15); }, marks: () => tourJupiterMarks() },
  { id: 'stars-galaxy', title: 'Our Sun’s path through the Milky Way', eyebrow: 'Read the lines, then follow the Sun', text: 'The Milky Way is our galaxy, and the yellow ring marks our Sun. Blue and gold curves show the Sun’s path before and after today. The thin circles are distance markers, like a map’s scale. The glowing arms contain many stars. Play slowly to follow the Sun, or turn on the galactic helix to see why its path never quite closes.', action: 'Explore the Milky Way', legend: [['#ffe9a8', 'Yellow ring', 'Our Sun right now', 'ring'], ['#6ad1ff', 'Blue path', 'The last 115 million years', 'line'], ['#ffb454', 'Gold path', 'The next 115 million years', 'line'], ['#6f8fc4', 'Thin circles', '16, 33 and 49 thousand light-years from the center', 'ring']], setup: () => { setHelix(false, { noFly: true }); setView('galaxy', { noIntro: true, tour: true }); S.tg.bloom = false; document.body.classList.add('tour-rings'); tourMilkyWay(); }, tick: dt => { GV.yaw += tourDrift(0.015) * dt; tourPathWindow(115); }, marks: () => tourSunMarks() },
  { id: 'neighbourhood', title: 'Meet our galaxy neighbours', eyebrow: 'The Local Group, with room to explore', text: 'Our Milky Way is one galaxy among many. Andromeda is the large neighbour moving slowly toward us, and Triangulum is another spiral nearby. Smaller dwarf galaxies travel with them. Drag to see that these are three-dimensional groups, not flat pictures. Purple labels elsewhere in the Atlas open real Hubble photographs.', action: 'Explore the Local Group', legend: [['#cfe0ff', 'Milky Way', 'Our home galaxy'], ['#ffe2b8', 'Andromeda', 'Our large neighbouring spiral'], ['#bfd6ff', 'Triangulum', 'The third large spiral in our group']], hideArrows: true, setup: () => { setView('galaxy', { noIntro: true, tour: true }); document.body.classList.add('tour-marksonly'); tourNeighbours(); }, tick: (dt, t) => { GV.yaw = TS.yaw0 + tourDrift(0.1) * Math.sin(t * 0.16); }, marks: () => tourNeighbourMarks() },
  { id: 'collision', title: 'When two galaxies dance', eyebrow: 'A slow encounter, billions of years ahead', text: 'Far in the future, the Milky Way and Andromeda may pass close and eventually join. Their stars rarely hit each other; gravity changes their paths instead. Watch the galaxies stretch into long tails, then settle into a new shape. Blue-white knots show where this simple model imagines new stars forming.', action: 'Explore the collision', legend: [['#cfe0ff', 'Two galaxies', 'The Milky Way and Andromeda'], ['#a8d4ff', 'Blue-white knots', 'Possible bursts of new stars'], ['#ffe9a8', 'Yellow ring', 'A test star on the Sun’s path']], hold: 37000, setup: () => { setView('galaxy', { noIntro: true, tour: true }); galScaleTo('merge'); GV.tween = null; TS.yaw0 = mgYaw(); GV.yaw = TS.yaw0; GV.playing = false; MG.auto = false; if (MG.ev) GV.mt = MG.ev.first - 1100; syncPlayUI(); }, tick: (dt, t) => tourCollisionTick(dt, t) },
  { id: 'sun-life', title: 'Watch the Sun grow older', eyebrow: 'A star’s life, from birth to white dwarf', text: 'The Sun is a star with a life story. It slowly gets brighter, then grows into a red giant. The green ring marks the zone where a planet could have liquid water. Watch Earth warm and lose its oceans before the Sun sheds its outer layers and leaves a tiny white dwarf. The planets and distances are enlarged so you can follow the story.', action: 'Explore the Sun’s life', legend: [['#ffb454', 'Changing star', 'The Sun through its life'], ['#3ddc84', 'Green ring', 'The habitable zone'], ['#6ad1ff', 'Earth', 'Watch its oceans and temperature change']], hold: 36000, setup: () => { if (GV.merge) exitMerge(); setView('system', { noFly: true, tour: true }); setLife(true); LIFE.tween = null; LIFE.playing = false; LIFE.u = 0.17; LIFE.yaw = 0.5; LIFE.pitch = 0.45; LIFE.dist = 3.4 * tourBack(0.8); syncPlayUI(); }, tick: (dt, t) => tourSunTick(dt, t) },
  { id: 'finish', title: 'Where will you explore next?', eyebrow: 'Every world is waiting for you', text: 'You have travelled from your own sky to the edge of our galaxy neighbourhood. Now choose your own adventure. The buttons at the bottom move from your sky, to Earth and Moon, to individual worlds, the Solar System, and the Galaxy. Open Chapters to revisit a favorite, or choose Explore here and follow your curiosity.', action: 'Start my adventure', setup: () => { setLife(false); tourSystem(); tourCam({ focus: 'Sun', yaw: 0.55, pitch: 0.5, dist: 175 * tourBack() }); tourPlayClock(172800); }, tick: dt => { CAM.yaw += tourDrift(0.05) * dt; } },
];
function tourSystem() { if (LIFE.on) setLife(false); if (GV.merge) exitMerge(); if (S.cmp) setCompare(false); setHelix(false, { noFly: true }); setView('system', { noFly: true, tour: true }); setScale(false); S.playing = false; syncPlayUI(); }
function tourFade(on) { const f = $('fade'); if (f) f.style.opacity = on ? 1 : 0; }
function tourSnapshot() {
  return {
    S: JSON.parse(JSON.stringify(S)), CAM: JSON.parse(JSON.stringify({ yaw: CAM.yaw, pitch: CAM.pitch, dist: CAM.dist, offset: CAM.offset, focus: CAM.focus })),
    GV: JSON.parse(JSON.stringify({ gt: GV.gt, playing: GV.playing, speed: GV.speed, drift: GV.drift, vex: GV.vex, dscale: GV.dscale, art: GV.art, gaia: GV.gaia, ob: GV.ob, follow: GV.follow, yaw: GV.yaw, pitch: GV.pitch, dist: GV.dist, tx: GV.tx, ty: GV.ty, tz: GV.tz, merge: GV.merge, mt: GV.mt })),
    LIFE: JSON.parse(JSON.stringify({ on: LIFE.on, playing: LIFE.playing, speed: LIFE.speed, u: LIFE.u, yaw: LIFE.yaw, pitch: LIFE.pitch, dist: LIFE.dist, tx: LIFE.tx, ty: LIFE.ty, tz: LIFE.tz })),
    HX: { on: HX.on, span: HX.span, K: HX.K }, SKY: { az: SKY.az, alt: SKY.alt, fov: SKY.fov, aimed: SKY.aimed }, cmp: S.cmp, cmpX: S.cmpX, cmpView: S.cmpView,
    body: document.body.className, guide: document.body.classList.contains('guide'), min: document.body.classList.contains('min'),
  };
}
function tourRestore() {
  const q = TOUR.snapshot; if (!q) return;
  narrationStop(); tourSceneReset(); if (LIFE.on) setLife(false); if (GV.merge) exitMerge(); if (S.cmp) setCompare(false);
  Object.assign(S, q.S); Object.assign(SKY, q.SKY); Object.assign(CAM, q.CAM); CAM.tween = null; CAM.from = null; CAM.blend = 1;
  Object.assign(GV, q.GV); GV.tween = null; Object.assign(LIFE, q.LIFE); LIFE.tween = null;
  HX.on = q.HX.on; HX.span = q.HX.span; HX.K = q.HX.K; document.body.classList.toggle('hx', HX.on);
  S.cmp = false; setView(q.S.view, { noFly: true, noIntro: true, tour: true });
  if (q.GV.merge) { GV.merge = true; document.body.classList.add('mg'); }
  if (q.LIFE.on) { LIFE.on = true; document.body.classList.add('life'); lifeBarSetup(); }
  if (HX.on) setHelix(true, { noFly: true, noPlay: true });
  if (q.cmp) setCompare(true);
  document.body.className = q.body; document.body.classList.remove('touring'); document.body.dataset.view = S.view;
  setGuide(q.guide, q.min); markView(); updateSkyUI(); syncGalUI(); syncPlayUI(); syncFov(); guideRender(true);
  TOUR.snapshot = null;
}
function tourSetState(state) {
  TOUR.state = state; document.body.classList.toggle('tour-paused', state === 'paused' || state === 'exploring');
  $('tourPlay').textContent = state === 'playing' || state === 'entering' ? '⏸' : '▶';
  $('tourPlay').setAttribute('aria-label', state === 'playing' || state === 'entering' ? 'Pause tour' : 'Resume tour');
  $('tourResume').style.display = state === 'paused' || state === 'exploring' ? '' : 'none';
  $('tourResumeTop').style.display = state === 'exploring' ? '' : 'none';
  $('tourExplore').style.display = state === 'exploring' ? 'none' : '';
  $('tourSceneActions').style.display = state === 'exploring' ? 'none' : '';
  $('tourHint').textContent = state === 'exploring' ? 'You have control. Resume when you are ready.' : state === 'paused' ? 'Paused. Explore this scene or resume the story.' : 'Drag the scene to pause and explore.';
}
function tourRender() {
  const c = TOUR_CHAPTERS[TOUR.index]; TOUR.chapter = c;
  $('tourEyebrow').textContent = c.eyebrow; $('tourTitle').textContent = c.title; $('tourText').textContent = c.text;
  $('tourLegend').innerHTML = c.legend ? '<b>READ THE SCENE</b>' + c.legend.map(x => `<div><i class="${x[3] || ''}" style="--marker:${x[0]}"></i><span><strong>${esc(x[1])}</strong><small>${esc(x[2])}</small></span></div>`).join('') : '';
  $('tourLegend').style.display = c.legend ? '' : 'none';
  $('tourCount').textContent = `${TOUR.index + 1} / ${TOUR_CHAPTERS.length}`;
  $('tourProgress').style.width = `${(TOUR.index + 1) / TOUR_CHAPTERS.length * 100}%`;
  $('tourExplore').textContent = c.action; $('tourPrev').disabled = TOUR.index === 0; $('tourNext').textContent = TOUR.index === TOUR_CHAPTERS.length - 1 ? 'Finish' : 'Next';
  const sceneActions = $('tourSceneActions'); sceneActions.innerHTML = '';
  for (const [label, body] of c.closeups || []) { const b = document.createElement('button'); b.className = 'tourSceneLink'; b.textContent = label; b.addEventListener('click', () => { tourExplore(); focusBody(body); }); sceneActions.appendChild(b); }
  sceneActions.style.display = TOUR.state === 'exploring' ? 'none' : '';
  document.body.classList.toggle('no-captions', !NARR.captions);
  document.querySelectorAll('#tourChapterList button').forEach((b, i) => { b.classList.toggle('on', i === TOUR.index); b.classList.toggle('visited', TOUR.visited.has(TOUR_CHAPTERS[i].id)); b.setAttribute('aria-current', i === TOUR.index ? 'step' : 'false'); });
}
async function tourGo(index) {
  if (!TOUR.active) return; const token = ++TOUR.token;
  narrationStop(); if (TOUR.wait) { TOUR.wait(); TOUR.wait = null; }
  document.body.classList.remove('tour-explore'); // picking a chapter from explore view brings the tour controls back
  TOUR.index = clamp(index, 0, TOUR_CHAPTERS.length - 1); const c = TOUR_CHAPTERS[TOUR.index];
  tourSetState('entering'); tourRender(); closePops(); $('tourChapters').classList.remove('open');
  tourFade(true); await new Promise(r => setTimeout(r, TOUR.reduced ? 0 : 420)); if (token !== TOUR.token) return;
  try { tourSceneReset(); tourClock(); c.setup(); if (c.tick) c.tick(0, 0); } catch (e) { console.warn('tour chapter', e); }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); if (token !== TOUR.token) return;
  tourFade(false); TS.view = S.view;
  TOUR.visited.add(c.id); tourSetState('playing'); tourRender();
  const words = c.text.split(/\s+/).length, minimumHold = tourWait(Math.max(c.hold || 8000, NARR.enabled ? 0 : words * 270));
  const playback = narrationPlay(c.id, `${c.title}. ${c.text}`);
  await Promise.all([playback, minimumHold]);
  if (token !== TOUR.token || !TOUR.active) return;
  if (TOUR.state !== 'playing') return;
  if (TOUR.index < TOUR_CHAPTERS.length - 1) tourGo(TOUR.index + 1); else { tourSetState('paused'); $('tourHint').textContent = 'Tour complete. Choose a chapter or start exploring.'; }
}
function tourLanguageRefresh() {
  if (!TOUR.active) return;
  const c = TOUR_CHAPTERS[TOUR.index]; $('tourText').textContent = c.text; narrationVoiceOptions();
  if (TOUR.state === 'playing') tourGo(TOUR.index);
}
function tourWait(ms) {
  const token = TOUR.token; return new Promise(resolve => { let done = false; const finish = () => { if (!done) { done = true; TOUR.wait = null; resolve(); } }; TOUR.wait = finish; const start = performance.now(); const check = () => { if (done) return; if (token !== TOUR.token || performance.now() - start >= ms) finish(); else setTimeout(check, 100); }; check(); });
}
function tourStart(index = 0) {
  if (TOUR.active) { tourExit(); return; }
  storyStop(); document.body.classList.remove('story-on', 'kidstart');
  TOUR.snapshot = tourSnapshot(); TOUR.active = true; TOUR.token++; TOUR.visited = new Set(); document.body.classList.add('touring'); $('tour').style.display = 'block'; $('btnTour').classList.add('on'); $('bars').style.display = 'none';
  ptrs.clear(); dragInfo = null; pinch0 = null;
  narrationInit(); narrationSetCaptions(NARR.captions); tourGo(index);
}
function tourPause(explore = false) {
  if (!TOUR.active || TOUR.state === 'exploring' || TOUR.state === 'entering') return;
  TOUR.token++; narrationPause(); if (TOUR.wait) { TOUR.wait(); TOUR.wait = null; }
  S.playing = false; GV.playing = false; LIFE.playing = false; syncPlayUI(); tourSetState(explore ? 'exploring' : 'paused');
}
function tourResume() { if (!TOUR.active) return; document.body.classList.remove('tour-explore'); tourGo(TOUR.index); }
function tourExplore() { if (!TOUR.active) return; tourPause(true); document.body.classList.add('tour-explore'); tourHandOver(); $('tourHint').textContent = 'Explore freely. Resume tour is above the dock.'; }
function tourExit() {
  KID.quiet = performance.now() + 3000; // restoring the old view must not start a story clip
  if (!TOUR.active) return; TOUR.active = false; TOUR.token++; narrationStop(); tourFade(false); if (TOUR.wait) { TOUR.wait(); TOUR.wait = null; }
  document.body.classList.remove('touring', 'tour-paused', 'tour-explore', 'no-captions'); $('tour').style.display = 'none'; $('tourChapters').classList.remove('open'); $('btnTour').classList.remove('on'); tourRestore(); TOUR.state = 'idle';
}
function tourCancel() { if (TOUR.active && TOUR.state === 'playing') tourPause(true); }
function tourInteraction() { if (TOUR.active && TOUR.state === 'playing') tourExplore(); }
function tourDirectory() {
  const box = $('tourChapterList'); box.innerHTML = TOUR_CHAPTERS.map((c, i) => `<button data-chapter="${i}"><span>${String(i + 1).padStart(2, '0')}</span><b>${esc(c.title)}</b><small>${esc(c.eyebrow)}</small></button>`).join('');
  box.addEventListener('click', e => { const b = e.target.closest('[data-chapter]'); if (b) tourGo(+b.dataset.chapter); });
}
function wire_tour() {
  tourDirectory();
  $('tourPlay').addEventListener('click', () => TOUR.state === 'playing' || TOUR.state === 'entering' ? tourPause() : tourResume());
  $('tourResume').addEventListener('click', tourResume); $('tourResumeTop').addEventListener('click', tourResume); $('tourExplore').addEventListener('click', tourExplore);
  $('tourPrev').addEventListener('click', () => tourGo(TOUR.index - 1)); $('tourNext').addEventListener('click', () => TOUR.index === TOUR_CHAPTERS.length - 1 ? tourExplore() : tourGo(TOUR.index + 1));
  $('tourExit').addEventListener('click', tourExit); $('tourReplay').addEventListener('click', () => tourGo(TOUR.index));
  $('tourChaptersBtn').addEventListener('click', () => { const open = !$('tourChapters').classList.contains('open'); $('tourChapters').classList.toggle('open', open); $('tourChaptersBtn').setAttribute('aria-expanded', String(open)); });
  $('tourMute').addEventListener('click', () => { const enable = !NARR.enabled; narrationSetEnabled(enable); if (enable && TOUR.active) tourGo(TOUR.index); });
  $('tourCaptions').addEventListener('click', () => narrationSetCaptions(!NARR.captions));
  $('tourTranscript').addEventListener('click', () => { $('tourText').hidden = !$('tourText').hidden; $('tourTranscript').classList.toggle('on', !$('tourText').hidden); });
  $('tourVoice').addEventListener('pointerdown', () => { $('tourVoice').style.cssText = 'max-width:220px;width:220px;opacity:1;pointer-events:auto;height:36px;background:#0b1322;border:1px solid #ffffff33;border-radius:8px;padding:0 6px'; });
  $('tourVoice').addEventListener('blur', () => { $('tourVoice').style.cssText = ''; });
  $('tourVoice').addEventListener('change', e => { NARR.voiceName = e.target.value; try { localStorage.setItem('ca.voiceName', NARR.voiceName); } catch (er) { } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && TOUR.active && TOUR.state === 'playing') tourPause(); });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => { TOUR.reduced = e.matches; });
}
