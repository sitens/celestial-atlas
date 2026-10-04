// Extract every English string passed to tr('...') (first argument) and check dictionaries for coverage.
// usage: node scripts/i18n_keys.js [es hi ...]   (language codes whose src/js/02_i18n_<code>.js should be checked)
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'js'), keys = new Set();
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith('.js') || f.startsWith('02_') || f.startsWith('01_')) continue;
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  const re = /\btr\(\s*('(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)/g; let m;
  while ((m = re.exec(src))) {
    const raw = m[1]; if (raw[0] === '`' && raw.includes('${')) continue;
    let s; try { s = (new Function('return ' + raw))(); } catch (e) { continue; }
    keys.add(s);
  }
}
// tooltip titles / descriptions live in tipFor() and TG_DESC (passed through d() -> tr()): take their quoted literals
{ const g = fs.readFileSync(path.join(dir, '55_guide.js'), 'utf8'); const blocks = [g.slice(g.indexOf('const TG_DESC'), g.indexOf('function initTips'))];
  for (const blk of blocks) { const re2 = /'((?:[^'\\\n]|\\.)*)'/g; let m2; while ((m2 = re2.exec(blk))) { let s; try { s = (new Function("return '" + m2[1] + "'"))(); } catch (e) { continue; } if (/^[a-z][A-Za-z0-9_:\-]*$/.test(s) || s.trim() !== s || s.length < 3 || /^in $/.test(s) || /^(tg:|sc-|v-)/.test(s) || /^[A-Z]{2,3}$/.test(s) && false) continue; if (/^\s*$/.test(s)) continue; keys.add(s); } } }
{ const html = fs.readFileSync(path.join(dir, '..', 'body.html'), 'utf8'); const re3 = /data-i18n="([^"]+)"/g; let m3; while ((m3 = re3.exec(html))) keys.add(m3[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"')); }
const extra = JSON.parse(fs.readFileSync(path.join(__dirname, 'i18n_extra.json'), 'utf8'));
for (const k of extra) keys.add(k);
const out = [...keys].sort();
fs.writeFileSync(path.join(__dirname, '..', 'data', 'i18n_keys.json'), JSON.stringify(out, null, 1));
console.log(out.length + ' English strings');
const ph = s => (s.match(/\{\d+\}/g) || []).sort().join(','), tags = s => (s.match(/<\/?[a-z]+/g) || []).sort().join(',');
let bad = 0;
for (const l of process.argv.slice(2)) {
  const f = path.join(dir, '02_i18n_' + l + '.js'); let dict = null;
  global.i18nRegister = (code, name, sp, d) => { dict = d; };
  new Function(fs.readFileSync(f, 'utf8'))();
  const miss = out.filter(k => dict[k] == null), extraKeys = Object.keys(dict).filter(k => !keys.has(k));
  const mism = out.filter(k => dict[k] != null && (ph(k) !== ph(dict[k]) || tags(k) !== tags(dict[k])));
  console.log(`${l}: ${out.length - miss.length}/${out.length} translated; missing ${miss.length}; placeholder/tag mismatches ${mism.length}; stale ${extraKeys.length}`);
  if (miss.length) console.log('  missing e.g.:', miss.slice(0, 8));
  if (mism.length) console.log('  mismatch e.g.:', mism.slice(0, 5).map(k => [k, dict[k]]));
  bad += miss.length + mism.length;
}
process.exit(bad ? 1 : 0);
