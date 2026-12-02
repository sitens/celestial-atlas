// ===================== 56_narration.js — local chapter audio with a device-speech fallback =====================
const NARR = {
  manifest: null, loading: null, audio: null, chapter: null, token: 0,
  enabled: true, captions: true, mode: 'audio', status: 'idle', error: '',
  utterance: null, resolve: null, reject: null, voices: [], voiceName: '',
};
try { NARR.enabled = localStorage.getItem('ca.narration') !== '0'; NARR.captions = localStorage.getItem('ca.captions') !== '0'; NARR.voiceName = localStorage.getItem('ca.voiceName') || ''; } catch (e) { }
function narrationInit() {
  if (NARR.audio) return;
  NARR.audio = new Audio(); NARR.audio.preload = 'none';
  NARR.audio.addEventListener('ended', () => narrationFinish(false));
  NARR.audio.addEventListener('error', () => narrationFinish(true, 'Audio could not be loaded.'));
  if ('speechSynthesis' in window) {
    const load = () => { NARR.voices = speechSynthesis.getVoices(); narrationVoiceOptions(); };
    load(); speechSynthesis.addEventListener('voiceschanged', load);
  }
}
async function narrationManifest() {
  if (NARR.manifest) return NARR.manifest;
  if (!NARR.loading) NARR.loading = fetch('narration/manifest.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('Narration manifest unavailable'); return r.json(); }).then(m => { NARR.manifest = m; return m; }).catch(e => { NARR.loading = null; throw e; });
  return NARR.loading;
}
function narrationChapter(id) {
  const lang = I18N.lang === 'en' ? 'en' : null, pack = lang && NARR.manifest && NARR.manifest.languages[lang];
  return pack && pack.chapters[id] ? pack.chapters[id] : null;
}
// Prefetch chapter audio into memory so a tap on Tour starts the voice at once (and the next chapter is ready before it is needed).
NARR.blobs = {};
function narrationPrefetch(id) {
  if (!NARR.blobs[id]) NARR.blobs[id] = narrationManifest().then(() => { const c = narrationChapter(id); return c ? fetch(c.url).then(r => r.ok ? r.blob() : null).then(b => b ? URL.createObjectURL(b) : null) : null; }).catch(() => { delete NARR.blobs[id]; return null; });
  return NARR.blobs[id];
}
function narrationPrefetchNext(id) {
  const pack = NARR.manifest && NARR.manifest.languages.en; if (!pack) return;
  const ids = Object.keys(pack.chapters), i = ids.indexOf(id); if (i >= 0 && ids[i + 1]) narrationPrefetch(ids[i + 1]);
}
function narrationVoiceOptions() {
  const sel = $('tourVoice'); if (!sel) return;
  const lang = I18N.speech[I18N.lang] || 'en-US', prefix = lang.slice(0, 2).toLowerCase();
  const voices = NARR.voices.filter(v => v.lang.toLowerCase().startsWith(prefix));
  sel.innerHTML = '<option value="">Best available device voice</option>' + voices.map(v => `<option value="${esc(v.name)}">${esc(v.name)} · ${esc(v.lang)}</option>`).join('');
  sel.value = voices.some(v => v.name === NARR.voiceName) ? NARR.voiceName : '';
}
function narrationSpeakFallback(text, token) {
  return new Promise((resolve, reject) => {
    if (!('speechSynthesis' in window)) { resolve(); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text), lang = I18N.speech[I18N.lang] || 'en-US';
    const candidates = NARR.voices.filter(v => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
    u.voice = candidates.find(v => v.name === NARR.voiceName) || candidates.find(v => v.default) || candidates[0] || null;
    if (u.voice) u.lang = u.voice.lang; else u.lang = lang;
    u.rate = 0.94; u.pitch = 1;
    NARR.utterance = u; NARR.resolve = resolve; NARR.reject = reject;
    u.onend = () => narrationFinish(false); u.onerror = e => narrationFinish(true, e.error === 'canceled' || e.error === 'interrupted' ? '' : 'Device narration failed.');
    speechSynthesis.speak(u);
  });
}
async function narrationPlay(id, text) {
  narrationInit(); narrationStop(); const token = ++NARR.token;
  NARR.chapter = id; NARR.status = 'loading'; NARR.error = ''; narrationStatus();
  if (!NARR.enabled) { NARR.status = 'muted'; narrationStatus(); return; }
  let chapter = null;
  try { await narrationManifest(); chapter = narrationChapter(id); } catch (e) { }
  if (token !== NARR.token) return;
  if (chapter) {
    try {
      const pre = await narrationPrefetch(id); if (token !== NARR.token) return; narrationPrefetchNext(id);
      NARR.mode = 'audio'; NARR.audio.src = pre || chapter.url; NARR.audio.preload = 'auto'; NARR.audio.load();
      await new Promise((resolve, reject) => {
        const done = () => { cleanup(); resolve(); }, fail = () => { cleanup(); reject(new Error('audio load')); };
        const cleanup = () => { NARR.audio.removeEventListener('canplay', done); NARR.audio.removeEventListener('error', fail); };
        NARR.audio.addEventListener('canplay', done, { once: true }); NARR.audio.addEventListener('error', fail, { once: true });
        if (NARR.audio.readyState >= 3) done();
      });
      if (token !== NARR.token) return;
      await NARR.audio.play(); NARR.status = 'playing'; narrationStatus();
      await new Promise(resolve => { NARR.resolve = resolve; if (NARR.audio.ended) { NARR.resolve = null; resolve(true); } });
      return;
    } catch (e) { if (token !== NARR.token) return; }
  }
  NARR.mode = 'browser'; NARR.status = 'playing'; NARR.error = chapter ? 'Using device narration.' : I18N.lang === 'en' ? 'Using device narration; prerecorded audio is unavailable.' : 'Using your device voice for this language.'; narrationStatus();
  await narrationSpeakFallback(text, token);
}
function narrationFinish(failed, message = '') {
  const resolve = NARR.resolve; NARR.resolve = NARR.reject = null; NARR.utterance = null;
  if (failed && message) { NARR.error = message; NARR.status = 'error'; }
  else if (NARR.status !== 'paused') NARR.status = 'ended';
  narrationStatus(); if (resolve) resolve(!failed);
}
function narrationPause() {
  if (!NARR.enabled) return;
  if (NARR.mode === 'audio' && NARR.audio && !NARR.audio.paused) NARR.audio.pause();
  else if (NARR.mode === 'browser' && 'speechSynthesis' in window) speechSynthesis.pause();
  NARR.status = 'paused'; narrationStatus();
}
function narrationResume() {
  if (!NARR.enabled) return;
  if (NARR.mode === 'audio' && NARR.audio && NARR.audio.src) NARR.audio.play().catch(() => { NARR.status = 'error'; narrationStatus(); });
  else if (NARR.mode === 'browser' && 'speechSynthesis' in window) speechSynthesis.resume();
  NARR.status = 'playing'; narrationStatus();
}
function narrationStop() {
  NARR.token++;
  if (NARR.audio) { NARR.audio.pause(); NARR.audio.removeAttribute('src'); NARR.audio.load(); }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const resolve = NARR.resolve; NARR.resolve = NARR.reject = null; NARR.utterance = null;
  if (resolve) resolve(false); NARR.status = 'idle'; narrationStatus();
}
function narrationSetEnabled(on) {
  NARR.enabled = !!on; try { localStorage.setItem('ca.narration', on ? '1' : '0'); } catch (e) { }
  if (!on) narrationPause(); else narrationStatus();
}
function narrationSetCaptions(on) { NARR.captions = !!on; try { localStorage.setItem('ca.captions', on ? '1' : '0'); } catch (e) { } document.body.classList.toggle('no-captions', !on); }
function narrationStatus() {
  const b = $('tourMute'); if (b) { b.textContent = NARR.enabled ? '🔊' : '🔇'; b.setAttribute('aria-label', NARR.enabled ? 'Mute narration' : 'Enable narration'); b.setAttribute('aria-pressed', String(!NARR.enabled)); }
  const c = $('tourCaptions'); if (c) { c.classList.toggle('on', NARR.captions); c.setAttribute('aria-pressed', String(NARR.captions)); }
  const s = $('tourAudioStatus'); if (s) s.textContent = NARR.status === 'loading' ? 'Loading narration…' : NARR.error || (NARR.mode === 'audio' && NARR.status === 'playing' ? 'Prerecorded narration' : NARR.mode === 'browser' && NARR.status === 'playing' ? 'Device narration' : '');
}
