// ===================== 55_guide.js — live narration, "what to try" tips, real-time tooltips, optional read-aloud (translatable via tr()) =====================
const GD = { key: '', html: '', tipsHtml: '', voice: false, last: 0, spoken: '', spokeAt: 0, speakT: 0 };
const fmtBig = (n, d = 0) => Number(n).toLocaleString('en-US', { maximumFractionDigits: d });
const speedLabel = () => { if (S.view === 'galaxy') return tr('{0} million years per second', Math.abs(GV.speed)); const s = SPEEDS.find(x => x[1] === S.speed); return s ? tr(s[0]) : `${S.speed}×`; };
const lightTime = km => { const s = km / 299792.458; return s < 90 ? `${s.toFixed(1)} ${tr('s')}` : s < 5400 ? `${(s / 60).toFixed(1)} ${tr('min')}` : s < 172800 ? `${(s / 3600).toFixed(1)} ${tr('h')}` : `${(s / 86400 / 365.25).toFixed(1)} ${tr('years')}`; };
function moonNow() { const t = ST.time, ph = A.MoonPhase(t), il = A.Illumination(A.Body.Moon, t); return { name: tr(moonPhaseName(ph)), pct: il.phase_fraction * 100, deg: ph }; }
function nearestEclipse() { const E = U.ecl; if (!E) return null; const c = [E.solarPrev, E.solarNext, E.lunarPrev, E.lunarNext].filter(Boolean).sort((a, b) => Math.abs(a.peak - S.t) - Math.abs(b.peak - S.t)); return c[0] || null; }
function earthSpeedKms() { const r = v3.len(ST.pos.Earth); return Math.sqrt(1.32712440018e11 * (2 / r - 1 / 149598023)); }
function scaleOfGalaxy() { if (GV.merge) return 'merge'; const d = GV.dist; return d < 0.014 ? 'sun' : d < 3.5 ? 'near' : d < 75 ? 'mw' : d < 450 ? 'sat' : d < 7350 ? 'lg' : d < 9.8e4 ? 'hub' : 'lan'; }
const eraName = gt => gt > -66 ? tr('the Cenozoic (age of mammals)') : gt > -252 ? tr('the Mesozoic (age of dinosaurs)') : gt > -541 ? tr('the Paleozoic') : tr('the Precambrian');
const num = x => `<span class="num">${x}</span>`;

function guideModel() {
  const v = S.view, when = fmtNice(S.t, tz()), tips = [], P = [], dateHtml = num(when);
  const play = (txt) => ({ i: S.playing || (v === 'galaxy' && GV.playing) ? '⏸' : '▶', t: txt, a: () => $('btnPlay').click() });
  let title = tr('Guide'), key = v;
  if (v === 'system' || v === 'planet' || v === 'earthmoon') {
    const earthAU = v3.len(ST.pos.Earth) / AU_KM, mo = moonNow(), moonKm = v3.len(v3.sub(ST.pos.Moon, ST.pos.Earth));
    if (LIFE.on && v === 'system') {
      const s = LIFE.st || lifeState(LIFE.u), lost = LIFE_PLANETS.filter(p => LIFE.u >= LIFE.engulf[p[0]]).map(p => p[0]), a = id => (LIFE_PLANETS.find(p => p[0] === id)[1] / s.M), eth = lifeEarth(s.L, 1 / s.M);
      title = tr('Life of the Sun') + ' · ' + tr(s.phase[2]); key += s.phase[2].slice(0, 6) + lost.length + eth.state.slice(0, 4);
      P.push(`<p>${num(lifeFmtT(s.t))} — ${esc(tr(s.phase[3]))}</p>`);
      const col = s.T > 9000 ? tr('blue-white') : s.T > 5200 ? tr('yellow-white') : s.T > 3900 ? tr('orange') : tr('red');
      P.push(tr('<p>Now the Sun shines at <b>{0}</b> times today’s luminosity, is <b>{1}</b> solar radii wide and <b>{2} K</b> at the surface ({3}), with {4} of its present mass.</p>', s.L >= 10 ? Math.round(s.L).toLocaleString('en-US') : s.L.toFixed(2), s.R >= 10 ? Math.round(s.R) : s.R >= 0.1 ? s.R.toFixed(2) : s.R.toFixed(3), Math.round(s.T).toLocaleString('en-US'), col, s.M.toFixed(2)));
      if (s.t < -0.01) P.push(tr('<p>A young Sun is ~30 % fainter than today (the “faint young Sun”), yet early Earth stayed warm thanks to a thicker greenhouse atmosphere.</p>'));
      else if (s.t < 0.9) P.push(tr('<p>The Sun is about halfway through its hydrogen-burning life — 4.57 billion years old, with ~5.4 billion to go on the main sequence. It brightens by ≈ 1 % every 100 million years.</p>'));
      else if (s.t < 5.4) {
        P.push(tr('<p>The green ring is the <b>habitable zone</b> ({0}–{1} AU). As the Sun brightens, its inner edge sweeps outward past Earth’s orbit about <b>1.1 billion years from now</b>: oceans evaporate (a “moist greenhouse”) and Earth turns <span style="color:#ff8a5a">hot</span>. Complex life on Earth would be long gone by +1.5 Gyr.</p>', s.hzIn.toFixed(2), s.hzOut.toFixed(2)));
        P.push(tr('<p>Earth now: about <b>{0} °C</b>, oceans <b>{1} %</b> left — {2}.</p>', Math.round(eth.T - 273.15), Math.round(eth.ocean * 100), tr(eth.state)));
      }
      else if (s.t < 7.59) P.push(tr('<p>As the envelope swells, Mercury and Venus are swallowed{0}. The planets’ orbits widen as the Sun loses mass (Earth’s would reach {1} AU), but the swollen Sun (up to {2} AU) reaches out to meet them.</p>', lost.length > 2 ? tr(', and Earth is probably dragged in by tidal forces') : '', a('Earth').toFixed(2), Math.round(256 * R_SUN_AU * 100) / 100));
      else if (s.t < 7.8) P.push(tr('<p>Helium burning, then a final fierce phase of thermal pulses blows the outer layers into space. The Sun ends up as a dense core about 54 % of its present mass.</p>'));
      else P.push(tr('<p>An Earth-sized stellar ember (about {0}× Earth’s width), fainter than a thousandth of today’s Sun. Mars-to-Neptune orbits have widened to {1}–{2} AU; Jupiter and beyond survive. The white dwarf cools for trillions of years toward a black dwarf.</p>', (s.R * 109.2).toFixed(1), a('Mars').toFixed(1), a('Neptune').toFixed(0)));
      P.push(tr('<p class="note" style="color:#8b97ae">Schematic view: distances use a square-root scale and planets are enlarged. Luminosity, size and mass follow published models (Sackmann+ 1993; Schröder &amp; Smith 2008). Temperatures are simple energy-balance estimates (gas giants: equilibrium values). Earth’s exact fate is still debated.</p>'));
      tips.push(play(tr('Press play to run the Sun’s life; slow phases (red giant to white dwarf) are stretched so you can watch them.')));
      tips.push({ i: '📅', t: tr('Drag the strip below to jump anywhere — or tap a milestone chip.') });
      tips.push({ i: '✥', t: tr('Drag to orbit, scroll to zoom in on the star, ✥ Move or WASD to pan.') });
      tips.push({ i: '✕', t: tr('Back to today’s Solar System.'), a: () => setLife(false) });
    } else if (v === 'earthmoon' || (v === 'planet' && S.selected === 'Moon')) {
      const lat = A.EclipticGeoMoon(ST.time).lat, near = Math.abs(lat) < 1.6;
      title = v === 'earthmoon' ? tr('Earth and the Moon, to scale') : tr('The Moon'); key += (near ? 'n' : '');
      P.push(tr('<p>{0}. The Moon is <b>{1} km</b> away (light takes <b>{2}</b>) — about 30 Earth-widths. It is <b>{3}</b>, {4}% lit, because the Sun\'s light falls on it from the direction shown by the shading.</p>', dateHtml, fmtBig(moonKm), lightTime(moonKm), mo.name, mo.pct.toFixed(0)));
      P.push(tr('<p>The Moon\'s orbit is tilted 5° to Earth\'s, so it is currently <b>{0}° {1}</b> of the Sun–Earth line plane. {2}</p>', Math.abs(lat).toFixed(1), lat >= 0 ? tr('north') : tr('south'), near ? tr('That is close enough to the plane for an <b>eclipse alignment</b> at new or full Moon — watch the shadow cones.') : tr('Too far off the plane for an eclipse this month: the Moon passes above or below Earth\'s shadow.')));
      tips.push({ i: '🌑', t: tr('Jump to the next eclipse so you can watch the shadow cross the Earth'), a: () => { $('evSel').value = 'solar-any'; jumpEvent(1); } });
      tips.push({ i: '🔍', t: tr('Scroll or pinch to zoom into Earth or the Moon; drag to rotate.') });
    } else if (v === 'planet') {
      const id = S.selected && BODY[S.selected] ? S.selected : 'Jupiter', d = BODY[id], dS = v3.len(ST.pos[id]), dE = id === 'Earth' ? 0 : v3.len(v3.sub(ST.pos[id], ST.pos.Earth));
      title = tr(id); key += id;
      P.push(tr('<p><b>{0}</b> — {1} across, {2}. A day lasts <b>{3}</b> and its year is <b>{4}</b>. On {5} it is <b>{6} AU</b> from the Sun{7}.</p>', tr(id), d.info.dia, d.info.mass, d.info.day, d.info.year, dateHtml, (dS / AU_KM).toFixed(2), id === 'Earth' ? '' : tr(' and <b>{0}</b> from Earth — light needs <b>{1}</b> to reach us', fmtKm(dE), lightTime(dE))));
      const mn = MOONS_OF[id] || []; if (mn.length) P.push(tr('<p>{0} moons shown: <b>{1}</b>. They move on the orbits drawn around it; click one to follow it.</p>', mn.length > 4 ? tr('Its largest') : tr('Its'), mn.join(', ')));
      if (id === 'Saturn') P.push(tr('<p>The rings are tilted toward the Sun and cast a real shadow on the globe; the globe shadows the rings on the far side.</p>'));
      if (id === 'Jupiter') P.push(tr('<p>Watch the four Galilean moons — shadows of Io, Europa, Ganymede and Callisto can cross Jupiter\'s face, and the moons slip into Jupiter\'s shadow.</p>'));
      if (id === 'Earth') P.push(tr('<p>The orange ring marks <b>{0}</b>; the globe is turned to the true sidereal angle for this moment, so the day/night line is exactly where it is in reality.</p>', esc(S.loc.name)));
      tips.push({ i: '🔭', t: tr('Pick another world: click any planet or moon in the scene, or a row in the Planets table.') });
      tips.push(play(mn.length ? tr('Press play: time runs at {0} — watch its moons orbit.', speedLabel()) : tr('Press play: time runs at {0} — watch it turn.', speedLabel())));
    } else {
      title = HX.on ? tr('The Solar System — moving through the Galaxy') : tr('The Solar System from above'); key += (HX.on ? 'h' : '') + (S.cmp ? 'c' : '') + (S.trueScale ? 't' : '');
      const planets = (U.up && U.up.rows) ? U.up.rows.filter(r => r.naked).map(r => tr(r.id)) : [];
      if (S.cmp) P.push(tr('<p><b>Left:</b> the textbook picture — the Sun stands still and the planets circle it in a flat plane. <b>Right:</b> the real motion — the whole system races along at <b>{0} km/s</b>, so each orbit is stretched into a corkscrew.</p>', HX.speedKms.toFixed(0)));
      if (HX.on) {
        const km = HX.speedKms * 3.15576e7 * HX.span;
        P.push(tr('<p>Every coloured spiral is a <b>real planet path</b> through space. The Sun travels <b>{0} km/s</b> around the Milky Way ({1} AU every year), toward Cygnus. In the {2} years drawn, the system moved <b>{3} billion km</b>. Earth (bright blue) makes one turn per year; Jupiter\'s coil takes 12 years; Neptune has barely begun its first.</p>', HX.speedKms.toFixed(0), HX.auPerYr.toFixed(0), HX.span, (km / 1e9).toFixed(0)));
        P.push(`<p>${hxPitchNote()}</p>`);
        tips.push({ i: '⇄', t: tr('Compare the flat picture with the real motion, side by side.'), a: () => $('hxCmp').click() });
        tips.push({ i: '✺', t: tr('Zoom out ×10 billion: see this helix as a tiny part of the Sun\'s orbit around the Galaxy.'), a: () => $('hxGal').click() });
        tips.push({ i: '⚙', t: tr('Options ▸ Helix: change the span and stretch of the corkscrews.'), a: () => $('btnOpt').click() });
      } else {
        P.push(tr('<p>{0}. You are looking down on the plane of Earth\'s orbit. <b>Earth</b> is <b>{1} AU</b> from the Sun ({2} its 1.000 AU average) and moving at <b>{3} km/s</b>. The Moon is <b>{4}</b> ({5}% lit).</p>', dateHtml, earthAU.toFixed(3), earthAU > 1 ? tr('a little beyond') : tr('a little inside'), earthSpeedKms().toFixed(1), mo.name, mo.pct.toFixed(0)));
        if (planets.length) P.push(tr('<p>From <b>{0}</b> tonight the naked-eye planets above the horizon are <b>{1}</b>.</p>', esc(S.loc.name), planets.join(', ')));
        P.push(tr('<p>Planet sizes are enlarged so you can see them (switch on <b>True scale</b> in Options to see how empty space really is). The Moon\'s orbit opens out as you fly in.</p>'));
        const ev = nearestEclipse(); if (ev) P.push(tr('<p>Nearest eclipse: a <b>{0} {1}</b> eclipse {2}.</p>', tr(ev.kind), tr(ev.type), fmtRel(ev.peak, S.t)));
        tips.push({ i: '〰', t: tr('Turn on the Helix chip (Options): see the planets corkscrew as the Sun carries them through the Galaxy.'), a: () => setHelix(true) });
      }
      tips.push(play(tr('Press play — time runs at {0} from {1}.', speedLabel(), fmtNice(S.t, tz()))));
      tips.push({ i: '👆', t: tr('Click a planet to learn about it; double-click to fly there. Drag to rotate, scroll or pinch to zoom.') });
      if (!HX.on) tips.push({ i: '🌌', t: tr('Tap Galaxy (bottom bar) to leave the Solar System and see where we sit in the Milky Way.'), a: () => setView('galaxy') });
      if (!HX.on) tips.push({ i: '☀', t: tr('Watch the Sun’s whole life — from birth to white dwarf — and what happens to the planets.'), a: () => setLife(true) });
    }
  } else if (v === 'sky') {
    const i = SKY.info; if (!i.sunDir) return { key: 'sky0', title: tr('The sky from here'), paras: ['<p>' + tr('Looking up from') + ' <b>' + esc(S.loc.name) + '</b>…</p>'], tips: [] };
    const mo = moonNow(), vis = Object.keys(i).filter(k => i[k] && i[k].vis && i[k].alt > 5 && ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'].includes(k)).map(k => tr(k));
    title = tr('The sky over {0}', S.loc.name.split(',')[0]); key += (i.obsc > 0.0005 ? 'e' : '') + (i.sunAlt > 0 ? 'd' : i.sunAlt > -12 ? 't' : 'n');
    const phase = i.sunAlt > 0 ? tr('daytime') : i.sunAlt > -6 ? tr('civil twilight') : i.sunAlt > -12 ? tr('nautical twilight') : i.sunAlt > -18 ? tr('astronomical twilight') : tr('full night');
    P.push(tr('<p>{0} at <b>{1}</b> — <b>{2}</b>: the Sun is {3} {4} the horizon, and the faintest stars you could see are about magnitude <b>{5}</b>.</p>', dateHtml, esc(S.loc.name), phase, num(i.sunAlt.toFixed(0) + '°'), i.sunAlt >= 0 ? tr('above') : tr('below'), Math.min(6.5, Math.max(-4, i.lim)).toFixed(1)));
    P.push(tr('<p>The Moon is <b>{0}</b> ({1}% lit) and {2}.{3}</p>', mo.name, mo.pct.toFixed(0), i.moonAlt > 0 ? tr('<b>{0}° high</b>', i.moonAlt.toFixed(0)) : tr('<b>below the horizon</b>'), vis.length ? ' ' + tr('Planets in the sky: <b>{0}</b>.', vis.join(', ')) : ''));
    if (i.obsc > 0.0005 && i.sunAlt > -1) P.push(tr('<p><b>A solar eclipse is happening here:</b> the Moon covers <b>{0}%</b> of the Sun{1}.</p>', (i.obsc * 100).toFixed(1), i.obsc > 0.9995 ? tr(' — <b>totality</b>: the corona is visible and the sky has darkened to twilight') : ''));
    else if (i.lunar && i.lunar.behind && i.lunar.penMag > 0 && i.moonAlt > -1) P.push(tr('<p><b>A lunar eclipse is under way:</b> the Moon is inside Earth\'s {0}{1}.</p>', i.lunar.umbMag > 0 ? tr('dark umbra') : tr('faint penumbra'), i.lunar.umbMag >= 1 ? tr(' — totality, and the red glow is sunlight bent through Earth\'s atmosphere') : ''));
    tips.push({ i: '☀', t: tr('Tap ☀ Sun or ☾ Moon (above the bar) to point the view at it.'), a: () => document.querySelector('[data-aim="' + (i.sunAlt > -3 ? 'sun' : 'moon') + '"]').click() });
    tips.push({ i: '🌙', t: tr('Scrub the timeline (or press play) to watch the night pass; stars wheel around the pole.') });
    tips.push({ i: '🌑', t: tr('Jump to the next eclipse visible here.'), a: () => { $('evSel').value = 'solar-here'; jumpEvent(1); } });
    tips.push({ i: '🔎', t: tr('Pinch or scroll to zoom the field of view; drag to look around. Constellations: Options ▸ Show.') });
  } else if (v === 'galaxy') {
    const sc = scaleOfGalaxy(), s = GV.sun || sunAt(GV.gt), gt = GV.gt; key += sc + (GV.drift ? 'd' : '');
    const era = eraName(gt), n = nearestArm(gt, GV.omega);
    if (S.cmp) {
      title = tr('Flat orbit vs the real helix'); key += 'cmp';
      P.push(tr('<p><b>Left:</b> the textbook picture — the Galaxy stands still and the Sun just circles it in a closed loop. <b>Right:</b> the real motion — the whole Galaxy also drifts ≈ <b>{0} km/s</b> through the Universe (toward the Great Attractor), so the Sun’s path never closes: it winds forward like a corkscrew.</p>', galDrift.speed.toFixed(0)));
      tips.push(play(tr('Press play to watch the Sun trace each path.'))); tips.push({ i: '↔', t: tr('Drag the divider to compare more of either side.') }); tips.push({ i: '✕', t: tr('End the comparison.'), a: () => $('gCmp').click() });
    } else if (sc === 'merge') {
      title = tr('The Milky Way – Andromeda collision'); key += (MG.ready ? mgPhase().slice(0, 12) : 'build') + MG.orient;
      if (!MG.ready) P.push(tr('<p>Running the simulation: 17,000 stars and gas clouds in three galaxies, with their dark-matter haloes, for 10 billion years…</p>'));
      else {
        const i = MG.info, e = MG.ev, f = MG.final, tG = GV.mt / 1000, sepLy = i.sep * LY_PER_KPC;
        P.push(tr('<p>{0} — {1}. The two centres are {2}{3}.</p>', num(GV.mt < 50 ? tr('Today') : '+' + tG.toFixed(2) + ' ' + tr('billion years')), esc(i.phase), sepLy < 6000 ? tr('<b>on top of each other</b>') : tr('<b>{0} thousand light-years</b> apart', fmtBig(sepLy / 1000, 0)), GV.mt < 50 ? tr(' (Andromeda is really 2.5 million light-years away; this scene is drawn at 1 : 1, centred on the pair)') : ''));
        if (GV.mt < e.first - 80) P.push(tr('<p>Andromeda is falling toward us at <b>~110 km/s</b>. Gravity — mostly from the dark-matter haloes that reach out ~100 kpc around each galaxy — is slowly pulling both discs toward a head-on encounter about <b>4 billion years</b> from now. Little <b>Triangulum (M33)</b> circles Andromeda and will be drawn in with it.</p>'));
        else if (GV.mt < e.second - 300) P.push(tr('<p>The first close pass came {0} billion years from now, at ~{1} kpc. Tidal forces fling stars into <b>long tails</b> and a <b>bridge</b>. Gas clouds that plough through the other galaxy are shocked and ignite <span style="color:#a8d4ff">blue-white star-forming knots</span>; dynamical friction slows the galaxies, so they fall back.</p>', (e.first / 1000).toFixed(1), fmtBig(e.firstR, 0)));
        else if (GV.mt < e.merged + 400) P.push(tr('<p>On the second approach the cores plunge through each other again and sink together. Stars almost never collide — they are light-years apart — so the galaxies pass through each other like two swarms of bees.</p>'));
        else if (f) P.push(tr('<p>The result is one smooth, reddish <b>elliptical galaxy</b> some call <b>Milkomeda</b>. Final state in this model: half the stars lie within <b>{0} thousand light-years</b> of the centre, shape ≈ {1} : {2} (axis ratios) — {3}. The discs are gone; star formation has stopped, so it fades to orange.</p>', fmtBig(f.rHalf * LY_PER_KPC / 1000, 0), f.ba.toFixed(2), f.ca.toFixed(2), f.ca > 0.75 ? tr('nearly spherical') : tr('a rounded, slightly flattened spheroid')));
        if (MG.sfh) P.push(tr('<p>Star formation right now: <b>×{0}</b> today’s rate, with <b>{1} %</b> of the gas still unused. It peaks (<b>×{2}</b>) about {3} billion years from now, then the gas runs out. <span style="color:#8b97ae">(Illustrative: gas is modelled by tracer particles; a cloud counts as shocked when it passes within 30 kpc of another galaxy’s centre.)</span></p>', i.sfr.toFixed(1), Math.round(i.gas * 100), MG.sfPeak.v.toFixed(1), (MG.sfPeak.tMyr / 1000).toFixed(1)));
        P.push(tr('<p>The <span style="color:#ffe9a8">yellow ring</span> is our Sun (a test star started on its present orbit): it now sits <b>{0} thousand light-years</b> from the middle. The planets are not disturbed — the Sun will probably be flung to the outskirts, not destroyed. By then the Sun itself is dying: <b>see “Sun’s life”</b>.</p>', fmtBig(i.sunDist * LY_PER_KPC / 1000, 0)));
        P.push(tr('<p>Andromeda’s disc is shown <b>{0}</b>. Change it to see how the encounter depends on spin: prograde discs throw out the longest tails.</p>', tr((MG_ORIENTS.find(o => o[0] === MG.orient) || MG_ORIENTS[0])[1])));
        P.push(tr('<p class="note" style="color:#8b97ae">Illustrative physics: a restricted simulation (stars and gas are test particles in three moving dark haloes with dynamical friction), tuned to published timelines — first pass ≈ 4 Gyr, second ≈ 6 Gyr, merged ≈ 6.5–7 Gyr (Cox &amp; Loeb 2008; van der Marel et al. 2012). Real gas would dissipate and sink to the centre; the true halo masses are uncertain.</p>'));
      }
      tips.push(play(tr('Press play: {0} million years pass every second. Reverse (⏪) runs the collision backwards.', Math.abs(GV.speed))));
      if (MG.ready) { tips.push({ i: '💥', t: tr('Jump to the first close pass.'), a: () => $('mgFirst').click() }); tips.push({ i: '🏁', t: tr('Jump to the final state (10 billion years from now).'), a: () => $('mgFinal').click() }); tips.push({ i: '🔄', t: tr('Change the Andromeda disc orientation in the bar above (prograde, retrograde, edge-on).') }); }
      tips.push({ i: '✥', t: tr('Drag to orbit, scroll to zoom, ✥ Move (or right-drag / WASD) to pan. Switch off Auto-frame to take the camera yourself.') });
      tips.push({ i: '☀', t: tr('See how the Sun’s own life ends about when this happens.'), a: () => { setView('system', { noFly: true }); setLife(true); } });
    } else if (GV.drift && (sc === 'mw' || sc === 'sat')) {
      title = tr('The Sun\'s true path: a helix through space');
      P.push(tr('<p>The Sun circles the Galaxy\'s centre — but the whole Galaxy is itself drifting ~<b>{0} km/s</b> toward the Great Attractor. Add the two motions and the Sun\'s path stops being a closed ring: it winds forward like a <b>corkscrew</b>, bobbing up and down through the disc as it goes. The glowing beads are the Sun\'s recent past and near future.</p>', galDrift.speed.toFixed(0)));
      P.push(tr('<p>For clarity the drift is drawn at <b>{0}%</b> of its real speed so the coils are visible (Options ▸ Galaxy ▸ Drift speed). The planets\' own, much tighter corkscrews are what you saw behind the Sun at the smallest scale.</p>', (GV.dscale * 100).toFixed(0)));
      tips.push(play(tr('Press play to watch the Sun trace the helix ({0} Myr per second).', Math.abs(GV.speed))));
      tips.push({ i: '↔', t: tr('Edge-on view: the coils rise and fall through the thin disc.'), a: () => $('gEdge').click() });
      tips.push({ i: '✕', t: tr('Switch off “Helix through space” to return to the flat orbit.'), a: () => $('gDrift').click() });
    } else if (sc === 'sun') { title = tr('Zooming into the Sun'); P.push(tr('<p>Falling toward the Sun… the Solar System is about <b>10 billion times</b> smaller than the Milky Way. Next you will see the planets\' helix.</p>')); }
    else if (sc === 'near') {
      title = tr('Our stellar neighbourhood');
      P.push(tr('<p>Each dot is a <b>real star</b> from ESA\'s Gaia mission, at its measured 3-D position (<b>{0}</b> shown in the wide view — a 1-in-12 sample of the bright stars within 1,000 pc — plus <b>{1}</b> more inside 100 pc as you zoom in). Colours are the stars\' true colours. The Sun is at the centre; rings mark 10, 50 and 250 parsecs (33, 163 and 815 light-years).</p>', fmtBig(GAIA.n), fmtBig(GAIA100.n)));
      P.push(tr('<p>The blue shell is the <b>Local Bubble</b>, a ~100 pc cavity of hot, thin gas blown out by supernovae. Nearby you can find the Hyades, Pleiades, Sco–Cen and the Orion Nebula. Everything here travels with the Sun around the Galaxy at ~220 km/s.</p>'));
      if (FAR.ob) P.push(tr('<p>The cyan stars are <b>{0} young, hot (O/B/early-A) stars</b> from Gaia at 100–650 pc. They are not scattered at random: they trace the tilted, ~2,300-light-year-wide <b>Gould Belt</b> — a ring of recent star formation that includes Orion and Sco–Cen. Our Sun happens to sit near its middle.</p>', fmtBig(FAR.ob.geometry.getAttribute('position').count)));
      tips.push({ i: '🔎', t: tr('Zoom in: the nearest named stars (Alpha Centauri, Sirius…) appear with distances in light-years.') });
      tips.push({ i: '✦', t: tr('Options ▸ Galaxy ▸ Young stars: show or hide the Gould Belt stars.'), a: () => $('btnOpt').click() });
    } else if (sc === 'mw') {
      title = gt === 0 ? tr('Our place in the Milky Way') : (gt < 0 ? tr('The Sun {0} million years ago', Math.abs(gt).toFixed(0)) : tr('The Sun {0} million years from now', Math.abs(gt).toFixed(0)));
      P.push(tr('<p>This is our Galaxy — <b>100,000 light-years</b> across but only about <b>1,000 thick</b> (try <b>Edge-on</b>). The Sun (yellow ring) is <b>{0} light-years</b> from the centre, circling at <b>{1} km/s</b>. One lap takes ~<b>223 million years</b>. On Earth this is {2}.</p>', fmtBig(s.R * LY_PER_KPC), s.speed.toFixed(0), era));
      P.push(tr('<p>{0} It also bobs up and down through the disc every ~70 million years — now <b>{1} pc {2}</b> the mid-plane.</p>', n.inside ? tr('The Sun is currently <b>inside the {0}</b> (model).', tr(ARMS[n.arm].name)) : tr('The Sun is between spiral arms; the nearest is the <b>{0}</b>, {1} kpc away (model).', tr(ARMS[n.arm].name), Math.abs(n.dist).toFixed(1)), Math.abs(s.y * 1000).toFixed(0), s.y >= 0 ? tr('above') : tr('below')));
      if (GV.drift) P.push(tr('<p>With <b>Helix through space</b> on, the Galaxy itself is moving ~{0} km/s toward the Great Attractor, so the Sun\'s path becomes a true helix.</p>', galDrift.speed.toFixed(0)));
      tips.push({ i: '↔', t: tr('Options ▸ Galaxy ▸ Edge-on: see the thin disc, the central bulge and the warp.'), a: () => $('gEdge').click() });
      tips.push(play(tr('Press play — the Sun laps the Galaxy; at {0} Myr/s one lap takes {1} seconds.', Math.abs(GV.speed), (223.5 / Math.abs(GV.speed)).toFixed(0))));
      tips.push({ i: '📅', t: tr('Drag the bottom strip to scrub ±650 million years; coloured bars show when the Sun crosses a spiral arm.') });
    } else if (sc === 'sat') {
      title = tr('The Milky Way\'s neighbours');
      P.push(tr('<p>The faint companions orbiting our Galaxy: the <b>Large</b> and <b>Small Magellanic Clouds</b> (160,000 and 200,000 light-years away), the stretched <b>Sagittarius dwarf</b> being torn apart, and tiny dwarf spheroidals like Draco, Sculptor and Fornax. Each is drawn as a 3-D cloud tilted at its measured inclination — the LMC is a barred disc seen almost face-on; the SMC is elongated along our line of sight.</p>'));
      tips.push({ i: '🖱', t: tr('Rotate the view: these are 3-D objects, not pictures.') });
    } else if (sc === 'lg') {
      const m = FAR.items.find(i => i.o.vr), dM = m ? m.pos.length() : 780;
      title = tr('The Local Group');
      P.push(tr('<p><b>Andromeda (M31)</b> is ~<b>{0} million light-years</b> away and rushing toward us at <b>110 km/s</b>; in about 4–5 billion years the two spirals will begin to merge. M31 is tilted 77.5° to our line of sight, so from here it looks edge-on-ish; <b>Triangulum (M33)</b> is the third big spiral. Dozens of dwarfs orbit these giants.</p>', fmtBig(dM * 3261.56 / 1000, 2)));
      tips.push({ i: '↻', t: tr('Orbit the view: M31\'s thin disc and our Milky Way are drawn in 3-D with their true tilts.') });
      tips.push({ i: '💥', t: tr('Watch the merger itself: tap Collision in the scale bar.'), a: () => galScaleTo('merge') });
    } else if (sc === 'hub') {
      title = tr('Famous galaxies around us');
      P.push(tr('<p>Purple labels mark galaxies you know from <b>Hubble Space Telescope</b> pictures, each placed from its catalogue direction and distance: the <b>Whirlpool</b> (M51, 28 million light-years), the <b>Sombrero</b> (M104, 31 Mly), <b>NGC 4414</b> (58 Mly), the barred spiral <b>NGC 1300</b> (61 Mly) and the colliding <b>Antennae</b> (72 Mly).</p>'));
      P.push(tr('<p>All of them lie inside our home supercluster. Our own Milky Way is the glowing point on the near side. Positions are real; the glows are markers, not photographs. <b>Click a purple label</b> to open its Hubble photo.</p>'));
      tips.push({ i: '↻', t: tr('Drag to orbit: the galaxies are scattered in every direction, not in a plane.') });
    } else {
      title = tr('Laniakea — our home supercluster');
      P.push(tr('<p>Laniakea (Hawaiian for “immense heaven”) is a region ~<b>{0} Mpc (520 million light-years)</b> across holding ~100,000 galaxies. Everything inside flows toward the <b>Great Attractor</b> (the Norma cluster region, ~220 million light-years away): the blue streamlines. The Local Group moves ~<b>{1} km/s</b> that way relative to the cosmic microwave background. This view is schematic — cluster positions are catalogue values; filaments are illustrative.</p>', LANIAKEA_INFO.diameterMpc, LANIAKEA_INFO.lgVelKms));
      tips.push({ i: '🔵', t: tr('The Shapley Concentration and Coma lie outside Laniakea, in neighbouring flows.') });
    }
    if (sc !== 'sun') tips.push({ i: '◎', t: tr('Use the scale bar: Planets ▸ Stars ▸ Milky Way ▸ Neighbours ▸ Local Group ▸ Laniakea.'), a: () => galScaleTo(sc === 'mw' ? 'sat' : 'mw') });
    tips.push({ i: '🌍', t: tr('Tap System (bottom bar) to return to the Solar System.'), a: () => setView('system') });
  }
  return { key: key + I18N.lang, title, paras: P, tips };
}
function plainText(h) { return h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }
function guideRender(force) {
  if (!ST) return;
  const body = document.body, on = body.classList.contains('guide');
  if (!on && !GD.voice && !force) return;
  let m; try { m = guideModel(); } catch (e) { console.warn('guide', e); return; }
  const html = m.paras.join(''), tipsKey = m.tips.map(t => t.i + t.t).join('|');
  if (m.title !== GD.title) { $('gdTitle').textContent = m.title; GD.title = m.title; }
  if (html !== GD.html) { $('gdText').innerHTML = html; GD.html = html; }
  if (tipsKey !== GD.tipsHtml) {
    GD.tipsHtml = tipsKey; GD.tipActs = m.tips.map(t => t.a || null);
    $('gdTips').innerHTML = '<h5>' + esc(tr('Try this')) + '</h5>' + m.tips.map((t, i) => `<button class="${t.a ? '' : 'passive'}" data-i="${i}"><i>${t.i}</i><span>${esc(t.t)}</span></button>`).join('');
  }
  document.documentElement.style.setProperty('--gdh', (on ? $('guide').offsetHeight + 8 : 0) + 'px');
  if (m.key !== GD.key) { GD.key = m.key; if (GD.voice) { clearTimeout(GD.speakT); GD.speakT = setTimeout(() => speakGuide(m), 900); } }
}
function speak(txt) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.rate = 0.94; u.pitch = 1; u.lang = I18N.speech[I18N.lang] || 'en-US'; const lang = u.lang.slice(0, 2).toLowerCase(), voices = speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().startsWith(lang)); u.voice = voices.find(v => v.name === NARR.voiceName) || voices.find(v => v.default) || voices[0] || null; speechSynthesis.speak(u); } catch (e) { } }
function speakGuide(m) {
  if (!GD.voice || !('speechSynthesis' in window)) return;
  const txt = plainText([m.title, ...m.paras.slice(0, 2)].join('. ')).slice(0, 700);
  if (txt === GD.spoken) return; GD.spoken = txt; speak(txt);
}
function speakText(txt) { if (!GD.voice || !('speechSynthesis' in window)) return; speak(txt); }
function setVoice(on) {
  GD.voice = !!on && 'speechSynthesis' in window; if (on && !GD.voice) toast(tr('This browser has no speech synthesis.'));
  try { localStorage.setItem('ca.voice', GD.voice ? '1' : '0'); } catch (e) { }
  $('gdVoice').classList.toggle('on', GD.voice); $('mmVoiceState').textContent = GD.voice ? tr('on') : tr('off');
  if (GD.voice) { GD.key = ''; GD.spoken = ''; guideRender(true); } else { try { speechSynthesis.cancel(); } catch (e) { } }
}
function setGuide(show, min) {
  document.body.classList.toggle('guide', !!show); if (min != null) document.body.classList.toggle('min', !!min);
  $('btnGuide').setAttribute('aria-pressed', !!show); $('gdMin').textContent = document.body.classList.contains('min') ? '▴' : '▾';
  try { localStorage.setItem('ca.guide', show ? (document.body.classList.contains('min') ? 'min' : '1') : '0'); } catch (e) { }
  guideRender(true);
}

// ---------- tooltips with live values ----------
const TG_DESC = {
  helix: ['Helix', 'Planets (and the Moon) corkscrew behind the Sun as it carries the Solar System through the Galaxy.'],
  bloom: ['Bloom', 'Soft glow around the brightest objects. Switches itself off if your device struggles.'],
  orbits: ['Orbits', 'Orbit lines for planets and moons.'], trails: ['Trails', 'Each planet\'s path over a span of years either side of now.'],
  labels: ['Labels', 'Names beside bodies, stars and galaxies.'], moons: ['Moons', 'Show or hide the moons.'],
  constellations: ['Constellations', 'Constellation lines and names (space and sky views).'], trueScale: ['True scale', 'Real sizes and distances: 1 scene unit = 1,000 km. Planets shrink to specks — space is mostly empty.'],
  shadows: ['Shadow cones', 'Umbra/penumbra cones of the Moon and Earth (visible at true scale).'], clouds: ['Clouds', 'The cloud layer on Earth.'], liveClouds: ['Live clouds', 'Drape real cloud cover for the picked hour (Open-Meteo) over the globe.'],
};
function tipFor(key, el) {
  const v = S.view, d = (t, dd, live) => ({ t: tr(t), d: dd ? tr(dd) : '', live }), nowS = x => tr('Now: {0}', x ? tr('ON') : tr('OFF'));
  if (key.startsWith('tg:')) { const k = key.slice(3), x = TG_DESC[k] || [k, ''], st = k === 'helix' ? HX.on : k === 'trueScale' ? S.trueScale : S.tg[k]; return d(x[0], x[1], nowS(st) + (k === 'liveClouds' ? ' · ' + CLOUD.status : '')); }
  switch (key) {
    case 'home': return d('Celestial Atlas', 'Return to the Solar System overview.', tr('Currently: {0}', v));
    case 'placeMenu': return d('Set your place', 'Use your device location or type exact latitude and longitude.', tr('Now: {0}', `${S.loc.name} (${S.loc.lat.toFixed(2)}°, ${S.loc.lon.toFixed(2)}°)`));
    case 'clock': return d('Time travel', 'Open the date, time, event-jump and famous-moments controls. Every view is a function of this one moment.', `${fmtLocal(S.t, tz())} ${tz().split('/').pop().replace(/_/g, ' ')} · UTC ${fmtUTC(S.t)} · ${S.live ? tr('LIVE') : tr('time travel')}`);
    case 'guide': return d('Live guide', 'Shows a plain-English description of what is on screen right now, with things to try.', tr('Now: {0}', document.body.classList.contains('guide') ? tr('showing') : tr('hidden')));
    case 'menu': return d('Menu', 'Time travel, side panels, eclipse finder, share link, read-aloud and credits.');
    case 'voice': return d('Read aloud', 'Speaks the narration whenever the topic changes, using your browser\'s voice.', nowS(GD.voice));
    case 'gdMin': return d('Collapse the guide', 'Shrink the guide to its title.');
    case 'timeline': return v === 'galaxy'
      ? d('Galactic time strip', 'Drag to move ±650 million years. Coloured bars: the Sun inside a spiral arm (model). Red ticks: mass extinctions.', `${GV.gt === 0 ? tr('now') : (GV.gt < 0 ? tr('{0} Myr ago', Math.abs(GV.gt).toFixed(0)) : '+' + GV.gt.toFixed(0) + ' Myr')} · ${TL.galHover || tr('hover for arm info')}`)
      : d('Timeline', 'Drag to scrub through time, scroll to zoom from a day to 500 years. Dots: eclipses (amber = solar, ringed = lunar), Moon phases, equinoxes and solstices.', `${fmtNice(S.t, tz())} · ${tr('span')} ${fmtDur(TL.span)} · ${tr('click a dot to jump')}`);
    case 'play': return v === 'galaxy' ? d(GV.playing ? 'Pause' : 'Play', 'Run galactic time: the Sun laps the Milky Way.', tr('Speed {0} Myr/s · galactic time {1} Myr', Math.abs(GV.speed), GV.gt.toFixed(0))) : d(S.playing ? 'Pause' : 'Play', S.live ? 'Freezes the live clock; then plays from here.' : 'Runs time forward from the picked moment.', `${speedLabel()} · ${fmtNice(S.t, tz())}`);
    case 'rev': return d('Run backward', 'Reverses the direction of time.', tr('Direction: {0}', (v === 'galaxy' ? GV.speed < 0 : S.dir < 0) ? tr('backward') : tr('forward')));
    case 'speed': return d('Playback speed', v === 'galaxy' ? 'Million years of galactic time per real second.' : 'How much simulated time passes per real second. Above 1 day/s the Earth stops spinning visibly.', tr('Now: {0}', speedLabel()));
    case 'now': return d(v === 'galaxy' ? 'Back to now' : 'Return to live', v === 'galaxy' ? 'Reset galactic time to the present.' : 'Jump back to the real clock.', v === 'galaxy' ? tr('Galactic time {0} Myr', GV.gt.toFixed(0)) : tr('Showing {0}', S.live ? tr('the live moment') : fmtRel(S.t, Date.now()).replace('in ', '+ ')));
    case 'opt': return d('Options', 'Toggles for this view: orbits, labels, true scale, bloom, helix and more.');
    case 'tour': return d('Cinematic tour', 'A guided flight from the Solar System, through the helix, out to the Milky Way and beyond.');
    case 'v-system': return d('Solar System', 'The planets from above, with moons and the Sun\'s helix option.', v === 'system' ? tr('You are here') : '');
    case 'v-earthmoon': return d('Earth–Moon', 'Earth and the Moon at true scale, with eclipse shadow cones.', v === 'earthmoon' ? tr('You are here') : tr('Moon is {0} km away', fmtBig(v3.len(v3.sub(ST.pos.Moon, ST.pos.Earth)))));
    case 'v-planet': return d('Planet focus', 'Fly to the selected body and see its moons.', tr('Selected: {0}', S.selected ? tr(S.selected) : '—'));
    case 'v-sky': return d('Sky from here', 'The real sky above your place at this moment: Sun, Moon, planets, stars, eclipses.', SKY.info.sunAlt != null ? tr('Sun {0}° · Moon {1}°', SKY.info.sunAlt.toFixed(0), SKY.info.moonAlt.toFixed(0)) : S.loc.name);
    case 'v-galaxy': return d('Galaxy', 'Leave the Solar System: the Milky Way, the Sun\'s orbit, neighbours, the Local Group and Laniakea.', GV.sun ? tr('Sun is {0}k ly from the centre', (GV.sun.R * LY_PER_KPC / 1000).toFixed(1)) : '');
    case 'aimSun': return d('Aim at the Sun', 'Points the sky view at the Sun and zooms in for eclipses.', SKY.info.sunAlt != null ? tr('Sun is {0}° {1}', SKY.info.sunAlt.toFixed(0), SKY.info.sunAlt >= 0 ? tr('high') : tr('below the horizon')) + (SKY.info.obsc > 0 ? ' · ' + tr('{0}% eclipsed', (SKY.info.obsc * 100).toFixed(0)) : '') : '');
    case 'aimMoon': return d('Aim at the Moon', 'Points the sky view at the Moon.', SKY.info.moonAlt != null ? tr('Moon is {0}° {1}', SKY.info.moonAlt.toFixed(0), SKY.info.moonAlt >= 0 ? tr('high') : tr('below the horizon')) : '');
    case 'mgAuto': return d('Auto-frame', 'Keeps both galaxies (and their tails) in view as they move. Turn it off to fly the camera yourself.', nowS(MG.auto));
    case 'mgOrient': return d('Andromeda disc orientation', 'Re-runs the collision with Andromeda spinning the observed way, along the orbit (prograde — longest tails), against it (retrograde) or edge-on. Results are cached in your browser.', tr('Now: {0}', tr((MG_ORIENTS.find(o => o[0] === MG.orient) || MG_ORIENTS[0])[1])));
    case 'pan': return d('Move mode', 'When on, one-finger / left-button drag pans the camera across space instead of rotating it. Always available: right-drag, Shift-drag, two-finger drag, or W A S D.', nowS(document.body.classList.contains('panmode')));
    case 'recenter': return d('Recenter', 'Fly back to the default centre for this view.');
    case 'life': return d('Sun’s life', 'Watch the Sun’s whole life: birth, today, red giant, planetary nebula, white dwarf — with the planets’ orbits.');
    case 'lifeExit': return d('Back to the planets', 'Leave the life-cycle view and return to today’s Solar System.');
    case 'cmpDiv': return d('Divider', 'Drag left or right to compare more of either side.');
    case 'sc-merge': return d('Collision', 'Andromeda and the Milky Way fall together and merge into one elliptical galaxy over the next ~7 billion years.', MG.ready ? tr('Now: {0}', `+${(GV.mt / 1000).toFixed(2)} Gyr`) : '');
    case 'hxCmp': return d('Compare', 'Split the screen: the textbook flat view (left) and the real moving system (right).', nowS(S.cmp));
    case 'gCmp': return d('Compare flat vs helix', 'Split the screen: the Galaxy at rest with the Sun circling it (left) and the Galaxy drifting so the Sun traces a helix (right).', nowS(S.cmp));
    case 'gOb': return d('Young stars (Gould Belt)', 'Hot, young O/B stars from Gaia at 100–650 pc. They trace the tilted Gould Belt ring of recent star formation.', nowS(GV.ob));
    case 'hxGal': return d('Zoom out to the Galaxy', 'See this helix as a tiny piece of the Sun\'s orbit around the Milky Way.');
    case 'gArt': return d('NASA artist\'s concept', 'Paints NASA/JPL\'s illustration under the model stars. It fades out edge-on, where the real 3-D shape shows.', nowS(GV.art));
    case 'gGaia': return d('Gaia stars', 'Real stars from ESA\'s Gaia mission around the Sun, visible when zoomed in.', tr('Now: {0}', `${tr(GV.gaia ? 'ON' : 'OFF')} · ${fmtBig(GAIA.n)} ${tr('stars')}`));
    case 'gDrift': return d('Helix through space', 'Adds the Galaxy\'s own 560 km/s motion so the Sun\'s path winds into a helix.', nowS(GV.drift));
    case 'gFollow': return d('Follow the Sun', 'Keeps the camera on the Sun as time runs.', nowS(GV.follow));
    case 'gTop': return d('Top view', 'Look straight down on the Galactic plane.');
    case 'gEdge': return d('Edge-on view', 'See the Milky Way from the side: a thin disc, a bulging core and a warp.');
    default:
      if (key.startsWith('sc-')) { const m = { sun: ['Planets', 'Zoom all the way into the Sun and the planets\' helix.'], near: ['Stars', 'Real Gaia stars around the Sun, the Local Bubble and the nearest named stars.'], mw: ['Milky Way', 'The whole Galaxy with the Sun\'s orbit.'], sat: ['Neighbours', 'The Magellanic Clouds and dwarf galaxies, drawn in 3-D.'], lg: ['Local Group', 'Andromeda, Triangulum and friends.'], hub: ['Famous galaxies', 'Showpieces from Hubble pictures — Whirlpool, Sombrero, NGC 4414, NGC 1300, the Antennae — at their real distances.'], lan: ['Laniakea', 'Our home supercluster and the flow to the Great Attractor.'] }[key.slice(3)]; return d(m[0], m[1], v === 'galaxy' ? tr('Camera distance {0}', GV.dist < 1 ? (GV.dist * 3261.56).toFixed(0) + ' ly' : GV.dist < 1000 ? fmtBig(GV.dist * 3.26156, 1) + ' kly' : fmtBig(GV.dist * 3.26156 / 1000, 1) + ' Mly') : ''); }
      return d(key, '');
  }
}
function initTips() {
  const tt = $('tt'); let cur = null, showT = 0, hideT = 0, lp = 0;
  const render = () => { if (!cur) return; const x = tipFor(cur.dataset.tip, cur); tt.innerHTML = `<b>${esc(x.t)}</b>${x.d ? '<br>' + esc(x.d) : ''}${x.live ? `<span class="live">${esc(x.live)}</span>` : ''}`; };
  const place = () => { const r = cur.getBoundingClientRect(), w = tt.offsetWidth, h = tt.offsetHeight; let x = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)), y = r.top > innerHeight * 0.45 ? r.top - h - 8 : r.bottom + 8; tt.style.left = x + 'px'; tt.style.top = Math.max(8, y) + 'px'; };
  const show = el => { cur = el; tt.style.display = 'block'; render(); place(); };
  const hide = () => { clearTimeout(showT); clearTimeout(hideT); cur = null; tt.style.display = 'none'; };
  document.addEventListener('mouseover', e => { if (e.pointerType === 'touch') return; const el = e.target.closest('[data-tip]'); if (!el) { if (cur) hide(); return; } if (el === cur) return; clearTimeout(showT); showT = setTimeout(() => show(el), 350); });
  document.addEventListener('mouseout', e => { const el = e.target.closest('[data-tip]'); if (el && !el.contains(e.relatedTarget)) hide(); });
  document.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { hide(); return; } const el = e.target.closest('[data-tip]'); clearTimeout(lp); if (el) lp = setTimeout(() => { show(el); clearTimeout(hideT); hideT = setTimeout(hide, 5000); }, 520); });
  document.addEventListener('pointerup', () => clearTimeout(lp)); document.addEventListener('pointercancel', () => clearTimeout(lp));
  setInterval(() => { if (cur) { render(); place(); } }, 500);
}
function wire_guide() {
  let g = '1'; try { g = localStorage.getItem('ca.guide'); } catch (e) { }
  const mobile = innerWidth < 900; if (g == null) g = mobile ? 'min' : '1';
  document.body.classList.toggle('guide', g !== '0'); document.body.classList.toggle('min', g === 'min' || (g == null && mobile));
  $('btnGuide').setAttribute('aria-pressed', g !== '0'); $('gdMin').textContent = document.body.classList.contains('min') ? '▴' : '▾';
  $('btnGuide').addEventListener('click', () => setGuide(!document.body.classList.contains('guide'), false));
  $('gdMin').addEventListener('click', () => { const m = !document.body.classList.contains('min'); setGuide(true, m); });
  $('gdVoice').addEventListener('click', () => setVoice(!GD.voice)); $('mmVoice').addEventListener('click', () => { setVoice(!GD.voice); closePops(); });
  $('mmLang').addEventListener('click', () => { cycleLang(); closePops(); });
  $('mmStory').addEventListener('click', () => { closePops(); setVoice(false); setGuide(false); narrationSetEnabled(true); runTour(); });
  $('gdTips').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (!b) return; const a = GD.tipActs[+b.dataset.i]; if (a) { try { a(); } catch (er) { console.warn(er); } } });
  GD.voice = false; $('mmVoiceState').textContent = tr('off');
  let lg = null; try { lg = localStorage.getItem('ca.lang'); } catch (e) { } if (!lg) { const nl = (navigator.language || 'en').slice(0, 2); lg = I18N.langs[nl] ? nl : 'en'; } setLang(lg);
  initTips();
  setInterval(() => guideRender(false), 600);
}
