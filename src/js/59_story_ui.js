// ===================== 59_story_ui.js — Kid mode: start screen + story card, spoken in the tour's recorded voice =====================
// Captions come from 59_story_data.js (generated); audio is narration/en/story/<clip>.mp3 (same neural voice as the guided tour).
// No device (robotic) speech is used here: if a clip is missing the card still shows its caption.
const KID = { on: true, audio: null, key: '', view: null, id: null, facts: [], i: 0, bodyT: 0, auto: false, autoT: 0, autoTok: 0, shownT: 0, hinted: false };
try { KID.hinted = sessionStorage.getItem('ca.hinted') === '1'; } catch (e) { }
KID.seen = new Set(); KID.badges = {};
try { KID.seen = new Set(JSON.parse(localStorage.getItem('ca.stickers') || '[]')); KID.badges = JSON.parse(localStorage.getItem('ca.badges') || '{}'); } catch (e) { }
try { const q = new URLSearchParams(location.search).get('kid'), ls = localStorage.getItem('ca.kid'); KID.on = q != null ? q !== '0' : ls !== '0'; } catch (e) { }
const STORY_VIEW_TITLE = { sky: 'My sky', earthmoon: 'Earth & Moon', planet: 'The Worlds', system: 'The Solar System', galaxy: 'Our Galaxy' };

function storyStop() { if (KID.audio) { KID.audio.pause(); } }
function storyPlay(key) {
  storyStop(); if (!key || !NARR.enabled) return;
  if (!KID.audio) { KID.audio = new Audio(); KID.audio.onended = () => storyAdvance(KID.autoTok); }
  KID.audio.src = 'narration/en/story/' + key + '.mp3';
  const p = KID.audio.play(); if (p && p.catch) p.catch(() => { });
}
function storyMuteIcon() { const b = $('stMute'); if (b) { b.textContent = NARR.enabled ? '🔊' : '🔇'; b.setAttribute('aria-pressed', String(!NARR.enabled)); } }
function storyShow(o) {
  $('stTitle').textContent = o.title; $('stText').textContent = o.text;
  $('stDots').innerHTML = o.n > 1 ? Array.from({ length: o.n }, (_, k) => '<i' + (k === o.i ? ' class="on"' : '') + '></i>').join('') : '';
  $('stNext').style.display = o.n > 1 ? '' : 'none'; $('stAuto').style.display = o.n > 1 ? '' : 'none'; $('stReplay').style.display = o.key ? '' : 'none';
  document.body.classList.add('story-on'); storyMuteIcon();
  const c = $('story'); c.classList.remove('stPop'); void c.offsetWidth; c.classList.add('stPop');
  KID.key = o.key; KID.shownT = performance.now(); storyPlay(o.key); storyArm(o);
}
// "Play all": read the preview and every fact in turn, hands-free. Any tap, new world or view change stops it.
function storyAutoSet(on, start) {
  KID.auto = !!on; clearTimeout(KID.autoT); KID.autoTok++; $('stAuto').textContent = on ? '■ Stop' : '▶ Play all'; $('stAuto').classList.toggle('pri', !!on);
  if (on && start) { KID.i = 0; storyFact(); } else if (!on) storyStop();
}
function storyArm(o) {
  clearTimeout(KID.autoT); if (!KID.auto) return;
  const tok = ++KID.autoTok, words = o.text.split(/\s+/).length;
  KID.autoT = setTimeout(() => storyAdvance(tok), NARR.enabled ? 5000 + words * 500 : 1500 + words * 330);   // backup if the clip never ends (muted / missing)
}
function storyAdvance(tok) {
  if (!KID.auto || tok !== KID.autoTok) return; clearTimeout(KID.autoT); const t2 = tok;
  setTimeout(() => { if (!KID.auto || t2 !== KID.autoTok) return; if (KID.i < KID.facts.length - 1) { KID.i++; storyFact(); } else storyAutoSet(false); }, 700);
}
function storyFact() { const n = KID.facts.length; storyShow({ title: KID.id, text: KID.facts[KID.i], key: KID.id + '-' + KID.i, n, i: KID.i }); }
function storyReady() { return KID.on && performance.now() > (KID.quiet || 0) && !(typeof TOUR !== 'undefined' && TOUR.active) && !document.body.classList.contains('kidstart'); }
function storyBody(id) {
  if (!storyReady()) return; storyAutoSet(false);
  KID.id = id; KID.i = 0; KID.bodyT = performance.now(); const f = STORY_BODIES[id];
  if (f) { KID.facts = f; storyFact(); }
  else { const d = BODY[id]; KID.facts = []; storyShow({ title: id, text: id + ' is a moon of ' + (d.parent || 'the Sun') + '. It is about ' + d.info.dia + ' across.', key: '', n: 1, i: 0 }); }
  if ((S.view === 'system' || S.view === 'planet') && CAM.focus !== id) focusBody(id);
  worldBarSync(); kidSticker(id);
}
function storyView(v) {
  if (!storyReady() || (v === 'planet' && performance.now() - KID.bodyT < 1800)) return; storyAutoSet(false);
  const t = STORY_VIEWS['view-' + v]; if (!t) return;
  KID.id = null; KID.facts = []; storyShow({ title: STORY_VIEW_TITLE[v] || v, text: t, key: 'view-' + v, n: 1, i: 0 });
}
function storyOnView() { worldBarSync(); if (S.view === KID.view) return; const first = KID.view == null; KID.view = S.view; if (!first) storyView(S.view); }

// Kids press play and expect motion: leave 'live' mode and pick a speed they can actually see (live 1x looks frozen).
function kidPlayPrep() {
  if (!KID.on || S.view === 'galaxy' || S.view === 'sky' || LIFE.on) return;
  if (S.live) { S.live = false; S.playing = false; }
  if (S.speed === 1) S.speed = S.view === 'system' ? 86400 : 3600;
}
// Cinematic idle: when nobody is touching the screen, the camera slowly circles the scene.
KID.touch = 0; for (const ev of ['pointerdown', 'wheel', 'keydown', 'touchstart']) document.addEventListener(ev, () => { KID.touch = performance.now(); }, { passive: true, capture: true });
function kidDrift(dt) {
  if (!KID.on || (typeof TOUR !== 'undefined' && TOUR.active) || CAM.tween || ptrs.size || LIFE.on || !(S.view === 'system' || S.view === 'planet' || S.view === 'earthmoon')) return;
  if (performance.now() - KID.touch > 4000) CAM.yaw += dt * 0.045;
}
// Planet and moon picker: tap any world to fly there, hear what you are looking at, and read facts.
const WB_PLANETS = ['Sun', 'Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
function worldBarBuild() {
  $('wbPlanets').innerHTML = WB_PLANETS.map(id => '<button data-id="' + id + '"><i style="background:' + BODY[id].color + '"></i>' + id + '</button>').join('');
  $('wbPlanets').insertAdjacentHTML('beforeend', '<span id="wbCount" title="Stickers collected"></span>');
  const go = e => { const b = e.target.closest('button[data-id]'); if (!b) return; KID.touch = performance.now(); selectBody(b.dataset.id); focusBody(b.dataset.id); };
  $('wbPlanets').addEventListener('click', go); $('wbMoons').addEventListener('click', go);
}
function worldBarSync() {
  const sel = S.selected, b = sel && BODY[sel], par = b ? (b.parent || sel) : null;
  $('wbPlanets').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.id === par));
  const moons = par && MOONS_OF[par] ? MOONS_OF[par].filter(m => STORY_BODIES[m]) : [], key = moons.join() + '|' + sel + '|' + KID.seen.size;
  $('wbCount').textContent = '⭐ ' + stickerCount() + '/' + stickerTotal(); $('wbPlanets').querySelectorAll('button').forEach(x => x.classList.toggle('seen', KID.seen.has(x.dataset.id)));
  if (key === worldBarSync.key) return; worldBarSync.key = key;
  $('wbMoons').innerHTML = moons.length ? '<span class="wbl">Moons of ' + par + ':</span>' + moons.map(m => '<button data-id="' + m + '" class="' + (m === sel ? 'on ' : '') + (KID.seen.has(m) ? 'seen' : '') + '"><i style="background:' + BODY[m].color + '"></i>' + m + '</button>').join('') : '';
}
// One gentle spoken hint per visit: if nobody has touched anything for a while, say how to spin and zoom.
function kidHintTick() {
  if (KID.hinted || !storyReady() || !['planet', 'system', 'galaxy'].includes(S.view)) return;
  const now = performance.now(); if (now - KID.shownT < 14000 || now - KID.touch < 14000 || KID.auto || (KID.audio && !KID.audio.paused)) return;
  KID.hinted = true; try { sessionStorage.setItem('ca.hinted', '1'); } catch (e) { }
  const k = S.view === 'galaxy' ? 'hint-galaxy' : 'hint-spin';
  KID.id = null; KID.facts = []; storyShow({ title: 'Try it!', text: STORY_VIEWS[k], key: k, n: 1, i: 0 });
}
setInterval(kidHintTick, 2000);
// Sticker book: every new world visited earns a sticker; meeting all planets (and later all moons) earns a spoken badge.
function stickerTotal() { return Object.keys(STORY_BODIES).length; }
function stickerCount() { return [...KID.seen].filter(id => STORY_BODIES[id]).length; }
function stickerPop(html) { const e = $('stickerPop'); e.innerHTML = html; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(stickerPop.t); stickerPop.t = setTimeout(() => e.classList.remove('on'), 2600); }
function kidSticker(id) {
  if (!STORY_BODIES[id] || KID.seen.has(id)) return;
  KID.seen.add(id); try { localStorage.setItem('ca.stickers', JSON.stringify([...KID.seen])); } catch (e) { }
  stickerPop('<b>⭐ New sticker!</b> ' + id + ' <small>' + stickerCount() + ' of ' + stickerTotal() + '</small>'); worldBarSync(true);
  const done = ids => ids.every(x => KID.seen.has(x)), moons = Object.keys(STORY_BODIES).filter(x => !WB_PLANETS.includes(x));
  const award = (name, key, title, ids) => { if (KID.badges[name] || !done(ids)) return false; KID.badges[name] = 1; try { localStorage.setItem('ca.badges', JSON.stringify(KID.badges)); } catch (e) { } setTimeout(() => { if (!storyReady()) return; storyAutoSet(false); KID.id = null; KID.facts = []; storyShow({ title, text: STORY_VIEWS[key], key, n: 1, i: 0 }); }, 3200); return true; };
  if (!award('planets', 'badge-planets', '🏅 Super Explorer!', WB_PLANETS)) award('moons', 'badge-moons', '🏅 Moon Master!', moons);
}
// Time machine: the timeline is hidden in kid mode, so give kids three big, safe time jumps.
function timeMOpen(on) {
  document.body.classList.toggle('timem-on', !!on); if (!on) return; storyAutoSet(false);
  $('tmText').textContent = STORY_VIEWS['time-open']; storyPlay('time-open');
  try { const b = localStorage.getItem('ca.bday'); if (b && !$('kidDate').value) $('kidDate').value = b; } catch (e) { }
}
function timeMCard(title, key) { timeMOpen(false); KID.id = null; KID.facts = []; storyShow({ title, text: STORY_VIEWS[key], key, n: 1, i: 0 }); }
function wire_timeM() {
  $('btnTimeM').addEventListener('click', () => timeMOpen(!document.body.classList.contains('timem-on')));
  $('tmClose').addEventListener('click', () => { storyStop(); timeMOpen(false); });
  $('tmBday').addEventListener('click', () => {
    const v = $('kidDate').value, m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); if (!m) { toast('Pick your birthday first, then press Go!'); return; }
    try { localStorage.setItem('ca.bday', v); } catch (e) { }
    KID.view = '__'; setTime(Date.UTC(+m[1], +m[2] - 1, +m[3], 12)); setView('system');
    timeMCard('🎂 ' + new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }), 'time-bday');
  });
  $('tmEcl').addEventListener('click', () => {
    let t = null; try { t = stepGlobal('solar', Date.now(), 1); } catch (e) { }   // next eclipse after TODAY, even if the clock is somewhere else
    if (!t) { toast('Still looking for the next eclipse. Try again in a moment.'); return; }
    KID.view = '__'; setTime(t.peak); setView('earthmoon');
    timeMCard('🌑 Next solar eclipse', 'time-eclipse');
  });
  $('tmFly').addEventListener('click', () => {
    KID.view = '__'; setView('system'); S.live = false; S.speed = 86400; S.playing = true; syncPlayUI(); uiTimeChanged();
    timeMCard('⏩ Time is flying', 'time-fly');
  });
  $('tmToday').addEventListener('click', () => { goLive(); timeMOpen(false); toast('Back to today!'); });
}
function kidStartHide() { document.body.classList.remove('kidstart'); storyStop(); }
function kidSet(on) {
  KID.on = !!on; try { localStorage.setItem('ca.kid', KID.on ? '1' : '0'); } catch (e) { }
  document.body.classList.toggle('kid', KID.on); $('mmKidState').textContent = KID.on ? 'on' : 'off';
  if (!KID.on) { storyStop(); document.body.classList.remove('story-on', 'kidstart'); }
  window.dispatchEvent(new Event('resize'));
}
function wire_story() {
  wire_timeM();
  worldBarBuild(); worldBarSync();
  document.body.classList.toggle('kid', KID.on); $('mmKidState').textContent = KID.on ? 'on' : 'off';
  if (NARR.enabled) setTimeout(() => narrationPrefetch('welcome'), 1500); // tour voice ready before the first tap
  for (const id of ['ksTour', 'btnTour']) $(id).addEventListener('pointerenter', () => narrationPrefetch('welcome'), { once: true });
  $('ksText').textContent = STORY_VIEWS.start.replace(/^Welcome, space explorer!\s*/, '');
  document.querySelector('.transport').addEventListener('click', e => { if (e.target.closest('#btnPlay')) kidPlayPrep(); }, true);
  $('mmKid').addEventListener('click', () => { kidSet(!KID.on); closePops(); if (KID.on) { KID.view = null; storyOnView(); KID.view = S.view; storyView(S.view); } });
  $('stAuto').addEventListener('click', () => storyAutoSet(!KID.auto, true));
  $('stClose').addEventListener('click', () => { storyAutoSet(false); storyStop(); document.body.classList.remove('story-on'); });
  $('stMute').addEventListener('click', () => { narrationSetEnabled(!NARR.enabled); if (!NARR.enabled) storyStop(); storyMuteIcon(); });
  $('stReplay').addEventListener('click', () => { storyAutoSet(false); storyPlay(KID.key); });
  $('stNext').addEventListener('click', () => { storyAutoSet(false); if (KID.facts.length) { KID.i = (KID.i + 1) % KID.facts.length; storyFact(); } });
  $('ksHear').addEventListener('click', () => storyPlay('start'));
  $('ksTour').addEventListener('click', () => { kidStartHide(); closePops(); narrationSetEnabled(true); runTour(); });
  $('ksSkip').addEventListener('click', kidStartHide);
  $('kidStart').querySelectorAll('.ksGrid button').forEach(b => b.addEventListener('click', () => { kidStartHide(); KID.view = '__'; setView(b.dataset.v); }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('kidstart')) kidStartHide(); });
}
function kidStartShow() { if (!KID.on || location.hash.length > 1) return; document.body.classList.add('kidstart'); try { $('ksTour').focus({ preventScroll: true }); } catch (e) { } }
