// ===================== 01_i18n.js — translations of the guide, tooltips and tour captions =====================
// tr('English text with {0} placeholders', a, b) looks the English string up in the current language's dictionary and falls back to the
// English text itself, so any string without a translation still works. Dictionaries live in 02_i18n_es.js, 02_i18n_hi.js, ...
const I18N = { lang: 'en', dict: {}, langs: { en: 'English' }, speech: { en: 'en-US' } };
function tr(en, ...args) {
  const d = I18N.lang === 'en' ? null : I18N.dict[I18N.lang]; let s = d && d[en] != null ? d[en] : en;
  if (args.length) s = s.replace(/\{(\d+)\}/g, (m, i) => args[+i] != null ? args[+i] : m);
  return s;
}
function i18nRegister(code, name, speechLang, dict) { I18N.dict[code] = dict; I18N.langs[code] = name; I18N.speech[code] = speechLang; }
function setLang(code) {
  if (!I18N.langs[code]) code = 'en'; I18N.lang = code; document.documentElement.lang = code;
  try { localStorage.setItem('ca.lang', code); } catch (e) { }
  if (typeof guideRender === 'function') { GD.key = ''; GD.html = ''; GD.title = ''; GD.tipsHtml = ''; guideRender(true); }
  const b = $('mmLang'); if (b) b.innerHTML = '🌐 ' + tr('Language') + ': <b>' + I18N.langs[code] + '</b>';
  if (typeof mgBarSetup === 'function' && MG.built) { const sel = $('mgOrient'); if (sel) { sel.innerHTML = ''; mgBarSetup(); mgSyncUI(); } }
  if (typeof lifeBarSetup === 'function') lifeBarSetup(true);
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = (el.classList.contains('d-only') ? ' ' : '') + tr(el.dataset.i18n); });
  if (typeof tourLanguageRefresh === 'function') tourLanguageRefresh();
}
function cycleLang() { const codes = Object.keys(I18N.langs), i = codes.indexOf(I18N.lang); setLang(codes[(i + 1) % codes.length]); }
