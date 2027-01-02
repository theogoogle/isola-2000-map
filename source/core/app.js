'use strict';
(async () => {
const $ = id => document.getElementById(id), stage = $('stage'), load = $('load');
const NX = ⟦js.NX⟧, BASE = 1500;     // terrain grid, metres
const COL = {green:'#1f9a4a', blue:'#1c63d6', red:'#d9263a', black:'#15181d'};
const LIFT = '#6a2bd0';
const NAMES = {green:'Green', blue:'Blue', red:'Red', black:'Black'};
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, small = matchMedia('(pointer:coarse)').matches;
const fm = n => Math.round(n).toLocaleString('en-GB') + ' m', km = n => n >= 1000 ? (n / 1000).toFixed(1) + ' km' : fm(n);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const pairs = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
if (!window.THREE || !THREE.OrbitControls) { load.textContent = 'The 3D library could not load. Check your connection and reload.'; return; }

/* ---------- data ---------- */
const sizes = {'terrain.json':⟦js.json⟧ get = async f => {
  const r = await fetch((window.SKI_DIR || '') + f); if (!r.ok) throw Error(f⟦js.Error⟧const rd = r.body.getReader(), parts = [];
  for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); got += value.length; load.textContent = ⟦js.textContent⟧Math.min(99, Math.round(got / ⟦js.round⟧; }
  return JSON.parse(await new Blob(parts).text());⟦js.text⟧] = await Promise.all(Object.keys(sizes).map(get)); }
catch (e) { load.textContent = 'The map data could not load. Reload to try again.'; return; }
const H = new Float32Array(NX * NY);
terr.forEach((r, j) => { let v = 0; r.forEach((d, i) => { v += d; H[j * NX + i] = v / 5; }); });
const F = new Uint8Array(NX * NY);
forest.forEach((r, j) => { let x = 0, on = 0; for (const n of r) { if (on) F.fill(1, j * NX + x, j * NX + x + n); x += n; on ^= 1; } });
const by = t => data.filter(o => o.t === t);
const pistes = by('piste'), lifts = by('lift'), roads = by('road'), links = by('link'), parks = by('park'), areas = by('area');
const peaks = by('peak').sort((a, b) => b.s - a.s || b.e - a.e);

const lots = by('parking').filter(o => o.n), plugs = by('charger'), eats = by('food'), wcs = by('wc');
const home = by('home')[0], route = by('route')[0]; route.main = route.p; home.guess = ⟦js.guess⟧;
const home0 = {...home};
try { const h = JSON.parse(localStorage.getItem('⟦id⟧-home')); if (h && isFinite(h.x) && isFinite(h.y)) Object.assign(home, {x:h.x, y:h.y, set:1, q:typeof h.q === 'string' ? h.q.slice(0, 160) : '', ⟦js.home⟧}); } catch (e) {}

/* Altitude at local metres (east, north), on the exact mesh triangles */
const alt = (x, y) => {
  const u = clamp(x / WX * NX - .5, 0, NX - 1.001), v = clamp((1 - y / WY) * NY - .5, 0, NY - 1.001);
  const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i, A = H[k], B = H[k + 1], C = H[k + NX], D = H[k + NX + 1];
  return a + b <= 1 ? A + a * (B - A) + b * (C - A) : D + (1 - a) * (C - D) + (1 - b) * (B - D);
};
const X = x => x - WX / 2, Z = y => WY / 2 - y;
const dense = (p, s) => { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / s)); for (let k = 1; k <= n; k++) o.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); } return o; };

/* ---------- scene ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({antialias:true, alpha:true, powerPreference:'high-performance'}); }
catch (e) { load.textContent = 'This browser has 3D graphics (WebGL) switched off, so the map cannot be drawn.'; return; }
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
stage.prepend(renderer.domElement);
const cv = renderer.domElement, scene = new THREE.Scene(), world = new THREE.Group(); scene.add(world);
scene.fog = new THREE.Fog(0xcfe5f3, ⟦js.THREE⟧);
const cam = new THREE.PerspectiveCamera(42, 1, 6, ⟦js.PerspectiveCamera⟧);
const ctl = new THREE.OrbitControls(cam, cv);
Object.assign(ctl, {enableDamping:!calm, dampingFactor:.09, screenSpacePanning:false, minDistance:26, maxDistance:⟦js.maxDistance⟧, maxPolarAngle:1.5, zoomSpeed:1.1});
const sunL = new THREE.DirectionalLight(0xfff4e2, .6), hemi = new THREE.HemisphereLight(0xeef5ff, 0xc3cedb, .82); sunL.position.set(.5, 1, .2); scene.add(sunL, hemi);
let EX = 1;
/*<air.js>*/

/*<sun.js>*/
/* ---------- terrain ---------- */
const TW = ⟦js.TW⟧, S = TW / WX, TH = Math.round(WY * S);
const relief = {slope:new Float32Array(NX * NY), north:new Float32Array(NX * NY), col:null};
const paper = document.createElement('canvas'); paper.width = TW; paper.height = TH;
const g = paper.getContext('2d'), tex = new THREE.CanvasTexture(paper);
tex.premultiplyAlpha = true; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
{
  const n = NX * NY, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), lit = new Float32Array(n), cx = WX / NX, cy = WY / NY;
  const at = (i, j) => H[clamp(j, 0, NY - 1) * NX + clamp(i, 0, NX - 1)];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = (i + .5) * cx, y = WY - (j + .5) * cy, h = H[k];
    pos.set([X(x), h - BASE, Z(y)], k * 3); uv.set([x / WX, y / WY], k * 2);
    const gx = (at(i + 1, j) - at(i - 1, j)) / (2 * cx), gz = (at(i, j + 1) - at(i, j - 1)) / (2 * cy);
    const steep = Math.hypot(gx, gz), slope = Math.atan(steep) * 57.3; relief.slope[k] = slope; relief.north[k] = steep > .001 ? clamp(steep / .3, 0, 1) * gz / steep : 0; const nz = Math.sin(i * 12.9 + j * 78.2) * 43758.5, r = nz - Math.floor(nz);
    const rock = clamp((slope - 37 + r * 8) / 12, 0, .85), c = F[k] ? [.68, .76, .75] : [.965, .98, 1];
    col.set([lerp(c[0], .55, rock), lerp(c[1], .53, rock), lerp(c[2], .53, rock)], k * 3);
  }
  /* how squarely each spot faces the light, and whether anything stands in between (sun.js) */
  const face = new Float32Array(n), litA = new THREE.BufferAttribute(face, 1), cast = new Float32Array(n).fill(9), castA = new THREE.BufferAttribute(cast, 1), nor = new Float32Array(n * 2); relief.cast = cast;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; nor[k * 2] = (at(i + 1, j) - at(i - 1, j)) / (2 * cx); nor[k * 2 + 1] = (at(i, j + 1) - at(i, j - 1)) / (2 * cy); }
  relief.light = (D, real, F1 = D) => {
    const q = 1.3 / Math.max(.45, Math.sqrt(Math.max(0, F1.y))); for (let k = 0; k < n; k++) { const a = nor[k * 2], b = nor[k * 2 + 1], d = (F1.y - a * F1.x - b * F1.z) / Math.sqrt(1 + a * a + b * b); face[k] = d <= 0 ? 0 : Math.min(1, d * q); }
    if (real) castFor(D, cast); else cast.fill(9);
    const t = castT.image.data; for (let k = 0; k < n; k++) t[k] = clamp(cast[k] * 127 + 128, 0, 255); castT.needsUpdate = litA.needsUpdate = castA.needsUpdate = true; };
  const idx = new Uint32Array((NX - 1) * (NY - 1) * 6); let q = 0;
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; idx.set([a, a + NX, a + 1, a + 1, a + NX, a + NX + 1], q); q += 6; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  relief.col = new THREE.BufferAttribute(col, 3); geo.setAttribute('color', relief.col); geo.setAttribute('lit', litA); geo.setAttribute('clearing', castA); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const mat = new THREE.MeshBasicMaterial({vertexColors:true, map:tex});
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, {uNight:AIR.night, uShade:AIR.shade, uSunC:AIR.sun, uPS:AIR.pShade, uPL:AIR.pSun, uLine:AIR.line, uWet:AIR.wet, uGlow:AIR.glow, uBeam:AIR.beam});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lit,clearing;varying float vLit,vCast,vAlt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit=lit;vCast=clearing;vAlt=position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit,vCast,vAlt;uniform float uNight,uLine,uWet,uBeam;uniform vec3 uShade,uSunC,uPS,uPL;uniform sampler2D uGlow;float ln(float v,float w){float f=fwidth(v);float d=abs(fract(v-.5)-.5)/max(f,1e-5);return (1.-smoothstep(w*.5,w*.5+1.,d))*(1.-smoothstep(.12,.4,f));}')
      .replace('#include <map_fragment>', 'vec4 t=texture2D(map,vUv);')
      .replace('#include <color_fragment>', `vec3 b=vColor;b=mix(b,vec3(.36,.47,.62),ln((vAlt+${BASE.toFixed(1)})/50.,.5)*.2);b=mix(b,vec3(.30,.40,.56),ln((vAlt+${BASE.toFixed(1)})/250.,.9)*.32);
        float sunl=mix(.25+.6*vLit,smoothstep(-1.,1.,vCast)*(.60+.40*vLit)*smoothstep(0.,.05,vLit),uBeam);vec3 alb=t.rgb+b*(1.-t.a);float z0=vAlt+${BASE.toFixed(1)};b*=mix(uShade,uSunC,sunl)*(1.-uWet*.16*smoothstep(uLine+60.,uLine-60.,z0));b=t.rgb*mix(uPS,uPL,sunl)+b*(1.-t.a);b+=alb*min(texture2D(uGlow,vUv).rgb,vec3(.95,.70,.42))*uNight*.85;
        if(uLine>-9e4){float e=abs(z0-uLine)/max(fwidth(z0),1e-4);b=mix(b,vec3(.12,.60,.98),(1.-smoothstep(1.,2.4,e))*.85);}diffuseColor.rgb=b;`);
  };
  world.add(new THREE.Mesh(geo, mat));
  // cut sides of the block
  const sp = [], sc = [], edge = (i0, j0, di, dj, m) => { for (let s = 0; s < m; s++) { const a = (j0 + dj * s) * NX + i0 + di * s, b = a + dj * NX + di, A = pos.subarray(a * 3, a * 3 + 3), B = pos.subarray(b * 3, b * 3 + 3), lo = -60;
    sp.push(A[0], A[1], A[2], A[0], lo, A[2], B[0], B[1], B[2], B[0], B[1], B[2], A[0], lo, A[2], B[0], lo, B[2]);
    for (const t of [1, 0, 1, 1, 0, 0]) sc.push(...(t ? [.62, .66, .72] : [.33, .38, .47])); } };
  edge(0, 0, 1, 0, NX - 1); edge(0, NY - 1, 1, 0, NX - 1); edge(0, 0, 0, 1, NY - 1); edge(NX - 1, 0, 0, 1, NY - 1);
  const sk = new THREE.BufferGeometry(); sk.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sk.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  { const m = new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.DoubleSide}); AIR.basic.push(m); world.add(AIR.skirt = new THREE.Mesh(sk, m)); }
}

/* ---------- pistes, roads and water painted on the snow ---------- */
let trip = null, aim = null, best = null;          // the way being shown, a start being chosen, the suggestions (route.js, after.js)
const show = {lifts:true, roads:true, parking:true, food:true, buildings:true, trees:true, names:true, altitude:true, snow:true}, on = {green:true, blue:true, red:true, black:true, ungroomed:true};
let sel = null, skiing = false, plan = null;
/* open and closed, from the resort's bulletin: built in, then replaced by a newer copy where the page can fetch one */
const LIVE = window.⟦js.window⟧ || '';
const RESORTS = [['isola', 'Isola 2000'], ['auron', 'Auron'], ['colmiane', 'La Colmiane'], ['valberg', 'Valberg'], ['tignes', 'Tignes and Val d’Isère'], ['flachau', 'Flachau']], ROOT = window.SKI_ROOT;
if (ROOT !== undefined || window.SKI_SWITCH) { const e = $('resort'); e.innerHTML = RESORTS.map(([k, n]) => `<option value="${k}"${k === '⟦id⟧' ? ' selected' : ''}>${n}</option>`).join(''); e.hidden = false; $('rname').hidden = true; e.onchange = () => { const k = e.value; try { localStorage.setItem('ski-resort', k); } catch (x) {} if (window.SKI_SWITCH) window.SKI_SWITCH(k); else location.href = ROOT + (k === 'isola' ? '' : k + '/'); }; addEventListener('pageshow', () => { e.value = '⟦id⟧'; }); }
const plain = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[-\u2019']/g, ' ').replace(/⟦js.replace⟧);
const bul = {at:'2026-12-⟦js.bul⟧;
const dated = () => { const d = new Date(bul.at), eve = d.getHours() >= 17, f = {weekday:'long', day:'numeric', month:'long'}; const t = new Date(d); if (eve) t.setDate(t.getDate() + 1); bul.day = t.toLocaleDateString('en-GB', f); bul.when = d.toLocaleDateString('en-GB', {day:'numeric', month:'long'}) + (/^(colmiane|auron)$/.test('⟦id⟧') || bul.at.slice(11) === '16:59' ? '' : ', ' + bul.at.slice(11)); t.setHours(24, 0, 0, 0); bul.old = Date.now() > +t; };
const useStatus = j => {
⟦js.useStatus⟧  const look = {lift:{}, piste:{}⟦js.piste⟧ for (const n in j.items[k] || {}) ⟦js.items⟧v.s === 'opened' || v.s === 'scheduled'⟦js.scheduled⟧; if (/^\d\d:\d\d$/.test(v.a) && /^\d\d:\d\d$/.test(v.z)) { o.a = v.a; o.z = v.z; } if (⟦js.test⟧v.g === 0 || v.g === 1) o.gr = v.g; if (typeof v.m === 'string'⟦js.string⟧) o.msg = v.m.slice(0, 160); }
  if (j.nolifts) for (const o of lifts) { o.nt = o.nu = 1; delete o.st; } else for (const o of lifts) o.nu = 0;
  bul.at = j.at; dated();
};
const goodStatus = j => j && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(j.at) && j.items && Object.keys(j.items.piste || {}).length > ⟦js.length⟧ && (j.nolifts || Object.keys(j.items.lift || {}).length > ⟦js.length2⟧try { const j = LIVE && JSON.parse(localStorage.getItem('⟦id⟧-status')); if (goodStatus(j) && j.at > bul.at) useStatus(j); } catch (e) {}
dated();
let status = !bul.old, roomy = false, calmLifts = false, leftOnly = false, done = {}, rode = {}, dayOnly = null, favOnly = false, fav = {};
try { const j = JSON.parse(localStorage.getItem('⟦id⟧-fav')); if (j && typeof j === 'object' && !Array.isArray(j)) fav = j; } catch (e) {}
const isFav = o => !!o && o.t === 'piste' && Object.prototype.hasOwnProperty.call(fav, o.n);
try { const j = JSON.parse(localStorage.getItem('⟦id⟧-done')); if (j && typeof j === 'object' && !Array.isArray(j)) done = j; } catch (e) {}
try { const j = JSON.parse(localStorage.getItem('⟦id⟧-rode')); if (j && typeof j === 'object' && !Array.isArray(j)) rode = j; } catch (e) {}
const isDone = o => !!o && (o.t === 'piste' || o.t === 'lift') && Object.prototype.hasOwnProperty.call(o.t === 'lift' ? rode : done, o.n), gone = o => o.t === 'piste' && (leftOnly && isDone(o) || !!dayOnly && !dayOnly.has(o)) || favOnly && o.t === 'piste' && !isFav(o);
const needsDrag = o => !!o && (o.k === 'Drag lift' || !!o.dr), away = o => calmLifts && needsDrag(o);
const shut = o => status && o.st !== 1⟦js.status⟧ o.st === 1 ? (o.word === 'opened' ? 'Open' : 'Due to open') + (o.a ? `, ${o.a} to ${o.z}` : '') : o.st === 0 ? ({delayed:'Delayed', on_hold:'Stopped for now', out_period:'Closed for the season'}[o.word] || 'Closed') + (o.msg ? '. ' + esc(o.msg) : '') : 'Not listed';
const ⟦js.const⟧line = (p, w, c, dash) => { g.lineWidth = w⟦js.lineWidth⟧ * S; g.strokeStyle = c; g.setLineDash(dash ? dash.map(d => d⟦js.dash⟧ * S) : []); g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i] * S, TH - p[i + 1] * S); g.stroke(); };
const fill = (p, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i] * S, TH - p[i + 1] * S); g.fill(); };
const chevrons = p => { const d = dense(pairs(p), 5); g.setLineDash([]); g.lineWidth = ⟦js.lineWidth2⟧ * S; g.strokeStyle = '#ffffffdd'; for (let i = 14; i < d.length - 4; i += ⟦js.length3⟧) { const [x, y] = d[i], a = Math.atan2(d[i + 1][1] - d[i - 1][1], d[i + 1][0] - d[i - 1][0]); g.beginPath(); for (const [f, s] of [[-⟦js.const2⟧5]]) g.lineTo((x + Math.cos(a) * f - Math.sin(a) * s) * S, TH - (y + Math.sin(a) * f + Math.cos(a) * s) * S); g.stroke(); } };
let thin = [];        // stretches of piste where the ground around is bare: only the prepared strip is white
const paint = () => {
  g.clearRect(0, 0, TW, TH); g.lineJoin = g.lineCap = 'round';
  ⟦js.round2⟧by('stream').forEach(o => line(o.p, 4, '#8fb6d466')); by('water').forEach(o => fill(o.p, '#b5d6ea'));
  if (show.roads) {
    roads.forEach(o => { if (o.k === 'track') line(o.p, 3, '#a08d7899', [14, 9]); });
    roads.forEach(o => { if (o.k !== 'track' && !(o.f & 1)) line(o.p, o.k === 'secondary' ? 15 : 9, '#ffffffcc'); });
    roads.forEach(o => { if (o.k !== 'track') o.f & 1 ? line(o.p, 7, '#4a505a88', [8, 8]) : line(o.p, o.k === 'secondary' ? 10 : 6, '#4a505a'); });
  }
  if (roomy) for (const big of [0, 1]) { g.globalAlpha = big ? .7 : .2; g.fillStyle = '#00b9c6'; g.beginPath(); for (const o of pistes) if (on[o.c] && o.wd === big) for (const p of o.rm) { for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i] * S, TH - p[i + 1] * S); g.closePath(); } g.fill('nonzero'); }
  if (thin.length) { g.globalAlpha = 1; for (const [o, p] of thin) if (on[o.c] && !shut(o)) line(p, 44, '#f6faff'); }
  g.globalAlpha = plan ? .32 : 1;
  if (show.parking) lots.forEach(o => { if (o.p.length > 5) { fill(o.p, o === sel ? '#ffd21f' : '#7fb0ea'); line([...o.p, o.p[0], o.p[1]], 3.5, '#0b57b7'); } });
  areas.forEach(o => { if (on.green) fill(o.p, o.n === 'Front de Neige' ? '#1f9a4a55' : '#e07a0033'); });
  parks.forEach(o => { if (on.red) line(o.p, 9, shut(o) ? '#8b95a3aa' : '#e07a00aa', [16, 12]); });
  links.forEach(o => { if (on[o.c]) { line(o.p, 13, '#fff'); line(o.p, 8, COL[o.c]); } });
  const ps = pistes.filter(o => on[o.c]), last = sel && sel.t === 'piste' ? sel : null;
  if (last && !ps.includes(last)) ps.push(last);
  if (last) { ps.splice(ps.indexOf(last), 1); ps.push(last); }
  const dim = o => { g.globalAlpha = o !== last && (away(o) || gone(o)) ? .16 : plan ? .32 : roomy && !o.wd && o !== last ? .3 : 1; };
  ps.forEach(o => { dim(o); if (o !== last) o.segs.forEach(p => line(p, shut(o) ? 18 : 26, '#ffffffee')); });
  ps.sort((a, b) => (a === last) - (b === last) || shut(b) - shut(a));
  ps.forEach(o => { dim(o); if (o === last && skiing) { o.segs.forEach(p => { line(p, 34, COL[o.c]); line(p, 27, '#f4f9fe'); }); return; }
    if (o === last) { o.segs.forEach(p => line(p, 62, '#ffd21f')); o.segs.forEach(p => line(p, 30, '#fff')); }
    o.segs.forEach(p => { if (shut(o)) return line(p, o === last ? 14 : 9, '#7d8896', [20, 20]); line(p, o === last ? 22 : 17, COL[o.c]); chevrons(p); }); });
  g.globalAlpha = 1;
  if (plan && !plan.loop) { const c = o => o.k === 'lift' ? LIFT : COL[o.c], A = plan.all; for (let i = A.length - 1; i >= 0; i--) A[i].steps.forEach(o => line(o.p, 54 + i * 20, HALO[i % HALO.length])); A.forEach(q => q.steps.forEach(o => { line(o.p, o.k === 'lift' ? 14 : 22, c(o)); chevrons(o.p); })); }
  if (plan && plan.loop) { const st = plan.loop.steps, c = o => o.k === 'lift' ? LIFT : COL[o.c]; if (!skiing) st.forEach(o => line(o.p, 50, '#ffd21f'));
    st.forEach(o => { if (skiing && o.k === 'ski') { line(o.p, 34, c(o)); line(o.p, 27, '#f4f9fe'); } }); st.forEach(o => { if (!skiing || o.k === 'lift') { line(o.p, o.k === 'lift' ? (skiing ? 5 : 16) : 24, c(o)); if (!skiing) chevrons(o.p); } }); }
  if (sel && sel.t === 'route') { line(route.p, 34, '#ffd21f'); line(route.p, 18, '#0b7a43'); chevrons(route.p); }
  if (home.guess) { const c = []; for (let a = 0; a < 6.4; a += .2) c.push(home.x + Math.cos(a) * 32, home.y + Math.sin(a) * 32); line(c, 5, '#ffb800', [11, 9]); }
  if (sel && sel.t === 'lift') line(sel.p, 40, '#ffd21f99');
  tex.needsUpdate = true;
};
paint();

/* ---------- where the snow lies ----------
   Météo-France gives the off-piste depth at 1,500, 2,000 and 2,500 m on north and on south slopes. In between, depth follows altitude and the way each slope faces. */
let snow = ⟦snow0⟧;
const goodSnow = j => j && ['n', 's'].every(k => Array.isArray(j[k]) && j[k].length === 3 && j[k].every(v => Number.isFinite(v) && v >= 0 && v < 1200)) && Number.isFinite(Date.parse(j.until));
try { const j = JSON.parse(localStorage.getItem('⟦id⟧-snow')); if (goodSnow(j) && Date.parse(j.until) >= Date.parse(snow.until)) snow = j; } catch (e) {}
const ZS = ⟦zs⟧, depthAt = (d, z) => z < ZS[0] ? Math.max(0, d[0] - (d[1] - d[0]) / (ZS[1] - ZS[0]) * (ZS[0] - z)) : z < ZS[1] ? lerp(d[0], d[1], (z - ZS[0]) / (ZS[1] - ZS[0])) : z < ZS[2] ? lerp(d[1], d[2], (z - ZS[1]) / (ZS[2] - ZS[1])) : Math.min(d[2] * 1.6, d[2] + Math.max(0, d[2] - d[1]) / (ZS[2] - ZS[1]) * (z - ZS[2]));
const snowDepth = (z, north) => lerp(depthAt(snow.s, z), depthAt(snow.n, z), .5 + north / 2);
const snowCover = (z, north, nz) => { const d = snowDepth(z, north); return d <= 0 ? 0 : clamp(d / lerp(30, 14, .5 + north / 2) + nz, 0, 1); };        // checked against the skiable limits in the bulletin: sunny slopes need more depth before the ground is fully covered
const patch = (() => { const h = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return v - Math.floor(v); }, f = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); }; return (x, y) => (f(x / 95, y / 95) * .6 + f(x / 34, y / 34) * .4 - .5) * 1.1; })();
const facingAt = (x, y) => { const gx = (alt(x + 12, y) - alt(x - 12, y)) / 24, gy = (alt(x, y + 12) - alt(x, y - 12)) / 24, m = Math.hypot(gx, gy); return {north:m > .001 ? clamp(m / .3, 0, 1) * -gy / m : 0, deg:(Math.atan2(-gx, -gy) * 57.3 + 360) % 360, m}; };
const paintSnow = () => {
  const c = relief.col.array, full = !show.snow;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, z = H[k], nz = Math.sin(i * 12.9 + j * 78.2) * 43758.5, r = nz - Math.floor(nz), rock = clamp((relief.slope[k] - 37 + r * 8) / 12, 0, .85), f = F[k], q = full ? 1 : snowCover(z, relief.north[k], patch(i * WX / NX, j * WY / NY) * 1.1), g = q * q * (3 - 2 * q);
    const t = clamp((z - 1900) / 500, 0, 1), b0 = f ? .44 : lerp(.62, .56, t), b1 = f ? .46 : lerp(.51, .48, t), b2 = f ? .32 : lerp(.32, .37, t);
    c[k * 3] = lerp(lerp(b0, f ? .68 : .965, g), .55, rock); c[k * 3 + 1] = lerp(lerp(b1, f ? .76 : .98, g), .53, rock); c[k * 3 + 2] = lerp(lerp(b2, f ? .75 : 1, g), .53, rock); }
  relief.col.needsUpdate = true; thin = [];
  if (!full) for (const o of pistes) for (const p of o.segs || [o.p]) { let run = []; const end = () => { if (run.length > 2) thin.push([o, run]); run = []; }; for (const [x, y] of dense(pairs(p), 15)) if (snowCover(alt(x, y), facingAt(x, y).north, 0) < .9) run.push(x, y); else end(); end(); } };
paintSnow(); paint();

/* ---------- geometry helpers ---------- */
const soup = () => ({p:[], c:[], u:[], n:[]});
const meshOf = (s, mat) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3)); if (s.c.length) q.setAttribute('color', new THREE.Float32BufferAttribute(s.c, 3)); if (s.u.length) q.setAttribute('uv', new THREE.Float32BufferAttribute(s.u, 2)); if (s.n.length) q.setAttribute('normal', new THREE.Float32BufferAttribute(s.n, 3)); else q.computeVertexNormals(); return new THREE.Mesh(q, mat); };
const G = {}; for (const k in show) { G[k] = new THREE.Group(); world.add(G[k]); }

/* ---------- roads: true-width asphalt laid on the ground ---------- */
{
  const s = soup(), W = {motorway:20, secondary:7, residential:5, unclassified:5, service:4, pedestrian:4};
  for (const o of roads) {
    if (!W[o.k] || o.f & 1) continue;
    const p = dense(pairs(o.p), 5), w = W[o.k] / 2, n = p.length, h0 = alt(...p[0]), h1 = alt(...p[n - 1]); let L, R;
    p.forEach(([x, y], i) => {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = -(b[1] - a[1]) / l * w, dy = (b[0] - a[0]) / l * w;
      const e = q => [X(x + q * dx), (o.f & 2 ? Math.max(lerp(h0, h1, i / (n - 1)), alt(x, y)) : Math.max(alt(x + q * dx, y + q * dy), alt(x, y) - .4)) + .7 - BASE, Z(y + q * dy)], l2 = e(1), r2 = e(-1);
      if (L) s.p.push(...L, ...R, ...l2, ...l2, ...R, ...r2); L = l2; R = r2;
    });
  }
  G.roads.add(meshOf(s, new THREE.MeshLambertMaterial({color:0x575d68, side:THREE.DoubleSide, polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-12})));
}

const inside = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
/* lift stations are drawn as lifts. A small surveyed building right there is the same station, so it is left out; a big one is the real hall, so no second hall is drawn. */
const housed = new Set(), dropped = new Set();
for (const o of lifts) if (o.k !== 'Moving carpet') for (const foot of [1, 0]) { const n = o.p.length, x = foot ? o.p[0] : o.p[n - 2], y = foot ? o.p[1] : o.p[n - 1]; for (const b of by('bld')) { if (Math.abs(b.p[0] - x) > 90 || Math.abs(b.p[1] - y) > 90) continue; const q = pairs(b.p); let ar = 0; q.forEach((c, i) => { const d = q[(i + 1) % q.length]; ar += c[0] * d[1] - d[0] * c[1]; }); ar = Math.abs(ar / 2); const mx = q.reduce((c, d) => c + d[0], 0) / q.length, my = q.reduce((c, d) => c + d[1], 0) / q.length, inn = inside(x, y, q), near = Math.hypot(mx - x, my - y); if (/Gondola|Cable|Funic/.test(o.k) && inn && ar > 90) housed.add(o.n + foot); else if (ar < 260 && (inn || near < 11) && b !== home.b) dropped.add(b); } }
/* ---------- buildings: surveyed footprint and height ---------- */
{
  const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d');
  k.fillStyle = '#fff'; k.fillRect(0, 0, 64, 64); k.fillStyle = '#7d8a9c'; k.fillRect(18, 18, 28, 26); k.fillStyle = '#e6d9c8'; k.fillRect(0, 54, 64, 7);
  const wt = new THREE.CanvasTexture(c); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.anisotropy = 4;
  const seed = [], wall = soup(), roof = soup(), tints = [[.83, .74, .63], [.77, .66, .54], [.87, .81, .73]], wood = [[.60, .42, .28], [.68, .49, .33], [.52, .37, .26]];
  by('bld').forEach((o, bi) => { if (dropped.has(o)) return;
    let r = pairs(o.p), area = 0; r.forEach((a, i) => { const b = r[(i + 1) % r.length]; area += a[0] * b[1] - b[0] * a[1]; }); if (area < 0) r = r.reverse(); area = Math.abs(area / 2);
    const gs = r.map(q => alt(...q)), lo = Math.min(...gs) - 2, mid = gs.reduce((a, b) => a + b) / gs.length, h = o.h || (area < 25 ? 2.5 : 4);
    const top = Math.max((o.h ? o.g : mid) + h, mid + 2.2), tint = (h > 11 || area > 500 ? tints : wood)[bi % 3]; let run = 0;
    const V = (q, z) => [X(q[0]), z - BASE, Z(q[1])];
    r.forEach((a, i) => { const b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 3.2)), v = (top - lo) / 3;
      wall.p.push(...V(a, lo), ...V(b, lo), ...V(b, top), ...V(a, lo), ...V(b, top), ...V(a, top)); wall.u.push(0, -v, n, -v, n, 0, 0, -v, n, 0, 0, 0); for (let q = 0; q < 6; q++) wall.c.push(...tint); run += l; });
    if (r.length === 4 && h < 11 && area < 320 && area > 25) {        // small chalet: pitched roof along the long side
      const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), [A, B, C, D] = d(r[0], r[1]) >= d(r[1], r[2]) ? r : [r[1], r[2], r[3], r[0]], m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], E1 = m(A, D), E2 = m(B, C), up = top + d(B, C) * .26;
      roof.p.push(...V(A, top), ...V(B, top), ...V(E2, up), ...V(A, top), ...V(E2, up), ...V(E1, up), ...V(C, top), ...V(D, top), ...V(E1, up), ...V(C, top), ...V(E1, up), ...V(E2, up));
      wall.p.push(...V(B, top), ...V(C, top), ...V(E2, up), ...V(D, top), ...V(A, top), ...V(E1, up)); for (let q = 0; q < 6; q++) { wall.u.push(.05, .05); wall.c.push(...tint); }
    } else for (const f of THREE.ShapeUtils.triangulateShape(r.map(q => new THREE.Vector2(...q)), [])) for (const i of f) roof.p.push(...V(r[i], top));
    while (seed.length < wall.p.length / 3) seed.push(bi * .6180339 % 1);
  });
  const wm = new THREE.MeshLambertMaterial({map:wt, vertexColors:true, side:THREE.DoubleSide}), rm = new THREE.MeshLambertMaterial({color:0xffffff, emissive:0x2a3038, side:THREE.DoubleSide}); AIR.emit.push(rm); inShade(rm);
  wm.onBeforeCompile = s => { s.uniforms.uNight = AIR.night; s.uniforms.uLit = AIR.lit; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float seed;varying float vSeed;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeed=seed;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSeed;uniform float uNight,uLit;').replace('#include <emissivemap_fragment>', `vec2 wi=floor(vUv),wq=fract(vUv);float wh=fract(sin(dot(wi,vec2(12.9898,78.233))+floor(vSeed*997.+.5)*.713)*43758.5453),wo=step(wh,uLit)*step(.281,wq.x)*step(wq.x,.719)*step(.3125,wq.y)*step(wq.y,.719);wo=mix(wo,uLit*.24,smoothstep(.35,1.1,max(fwidth(vUv.x),fwidth(vUv.y))));totalEmissiveRadiance+=wo*uNight*mix(vec3(1.,.58,.22),vec3(1.,.84,.58),fract(wh*7.))*(.8+.6*fract(wh*13.));`); };        // a lit window here and there, fewer as the night goes on
  inShade(wm); const wallM = meshOf(wall, wm); wallM.geometry.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1)); G.buildings.add(wallM, meshOf(roof, rm));
}

/* ---------- my chalet: yellow shell over the chosen building ---------- */
let shell = null;
const markHome = () => {
  if (shell) { G.buildings.remove(shell); shell.geometry.dispose(); shell = null; } home.b = by('bld').find(o => inside(home.x, home.y, pairs(o.p))); if (home.guess || !home.b) return;
  const o = home.b, r = pairs(o.p), n = r.length, mx = r.reduce((a, q) => a + q[0], 0) / n, my = r.reduce((a, q) => a + q[1], 0) / n, e = r.map(q => [mx + (q[0] - mx) * 1.05, my + (q[1] - my) * 1.05]), lo = Math.min(...r.map(q => alt(...q))) - 2, top = Math.max(o.g + (o.h || 4), alt(mx, my) + 2.2) + .6, s = soup(), V = (q, z) => [X(q[0]), z - BASE, Z(q[1])];
  e.forEach((a, i) => { const b = e[(i + 1) % n]; s.p.push(...V(a, lo), ...V(b, lo), ...V(b, top), ...V(a, lo), ...V(b, top), ...V(a, top)); });
  for (const f of THREE.ShapeUtils.triangulateShape(e.map(q => new THREE.Vector2(...q)), [])) for (const i of f) s.p.push(...V(e[i], top));
  shell = meshOf(s, new THREE.MeshLambertMaterial({color:0xffcf1a, emissive:0x3a2c00, side:THREE.DoubleSide})); G.buildings.add(shell);
};
markHome();

/* ---------- road signs to ⟦js.signs⟧, pointing along the drive ---------- */
{
  const face = left => { const c = document.createElement('canvas'); c.width = 640; c.height = 180; const k = c.getContext('2d'); if (left) { k.translate(640, 0); k.scale(-1, 1); }
    const shape = m => { k.beginPath(); k.moveTo(m, m); k.lineTo(545, m); k.lineTo(636 - m * 1.3, 90); k.lineTo(545, 180 - m); k.lineTo(m, 180 - m); k.closePath(); k.fill(); };
    k.fillStyle = '#fff'; shape(2); k.fillStyle = '#0b7a43'; shape(13); k.setTransform(1, 0, 0, 1, 0, 0); k.fillStyle = '#fff'; k.font = '600 ⟦js.font⟧ Jost, Arial, sans-serif'; k.textBaseline = 'middle'; k.fillText('⟦js.fillText⟧); k.textAlign = 'right'; k.fillText(String(route.km), left ? 592 : 520, 96);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return new THREE.MeshBasicMaterial({map:t, alphaTest:.5}); };
  const go = () => { const pl = new THREE.PlaneGeometry(24, 6.75), a = face(false), b = face(true), grey = new THREE.MeshLambertMaterial({color:0x8b95a3}), rp = dense(pairs(route.p), 6);
    for (⟦js.route⟧ let bi = 1, bd = 1e9; rp.forEach((q, i) => { const d = Math.hypot(q[0] - qx, q[1] - qy); if (d < bd) { bd = d; bi = i; } }); const A = rp[Math.max(0, bi - 2)], B = rp[Math.min(rp.length - 1, bi + 6)], l = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / l, dy = (B[1] - A[1]) / l, x = rp[bi][0] - dy * 9, y = rp[bi][1] + dx * 9;
      const s = new THREE.Group(), f = new THREE.Mesh(pl, a), k = new THREE.Mesh(pl, b); f.position.set(0, 15, .3); k.position.set(0, 15, -.3); k.rotation.y = Math.PI; s.add(f, k); for (const o of [-6, 5]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 20, 8), grey); p.position.set(o, 8, 0); s.add(p); }
      s.position.set(X(x), alt(x, y) - BASE, Z(y)); s.rotation.y = Math.atan2(dy, dx); G.roads.add(s); } };
  (document.fonts ? document.fonts.load('600 100px Jost').catch(() => 0) : Promise.resolve()).then(go);
}

/*<lifts.js>*/
/* direction of travel: arrows that run uphill, and a disc where you board */
const nArr = guides.reduce((a, c) => a + c.n, 0), arrG = new THREE.BufferGeometry();
{ const o = [[-.62, .62, 0], [.95, 0, 0], [-.62, -.62, 0], [-.42, .34, .03], [.52, 0, .03], [-.42, -.34, .03]]; arrG.setAttribute('position', new THREE.Float32BufferAttribute([0, 2, 1, 3, 5, 4].flatMap(i => o[i]), 3)); arrG.setAttribute('color', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 1].flatMap(w => w ? [1, 1, 1] : [.36, .1, .78]), 3)); }
const arrows = new THREE.InstancedMesh(arrG, new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.DoubleSide}), nArr); arrows.frustumCulled = false; G.lifts.add(arrows);
const aA = new THREE.Vector3(), aB = new THREE.Vector3(), aX = new THREE.Vector3(), aY = new THREE.Vector3(), aZ = new THREE.Vector3(), aM = new THREE.Matrix4(), aS = new THREE.Vector3(); let run = 0;
const moveArrows = dt => { run += dt * clamp(cam.position.distanceTo(ctl.target) * .012, 6, 60); let i = 0; for (const c of guides) for (let k = 0; k < c.n; k++) { const f = ((k + .5) / c.n + run / c.len) % 1; along(c.a, f - .012, aA); along(c.a, f + .012, aB); along(c.a, f, cP); const d = cam.position.distanceTo(cP), z = shut(c.o) || away(c.o) || d < 170 ? 1e-4 : clamp(d * .0095, 2, 70) * clamp(Math.min(f, 1 - f) * 14, .05, 1) * clamp((d - 170) / 260, .05, 1); aX.subVectors(aB, aA).normalize(); aZ.subVectors(cam.position, cP).normalize(); aZ.addScaledVector(aX, -aZ.dot(aX)).normalize(); aY.crossVectors(aZ, aX); cP.addScaledVector(aZ, z * .4); aM.makeBasis(aX, aY, aZ).scale(aS.set(z, z, z)).setPosition(cP); arrows.setMatrixAt(i++, aM); } arrows.instanceMatrix.needsUpdate = true; };
const discs = []; { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'); k.fillStyle = '#fff'; k.beginPath(); k.arc(32, 32, 31, 0, 7); k.fill(); k.fillStyle = LIFT; k.beginPath(); k.arc(32, 32, 26, 0, 7); k.fill(); k.fillStyle = '#fff'; k.beginPath(); for (const [x, y] of [[32, 13], [48, 32], [38, 32], [38, 49], [26, 49], [26, 32], [16, 32]]) k.lineTo(x, y); k.fill();
  const m = new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c), sizeAttenuation:false, alphaTest:.3}); for (const l of lifts) { if (l.k === 'Funicular') continue; const q = new THREE.Sprite(m); q.center.set(.5, 0); q.position.set(X(l.p[0]), alt(l.p[0], l.p[1]) - BASE + (l.k === 'Moving carpet' ? 5 : l.k === 'Drag lift' ? 8 : l.k === 'Cable car' ? 20 : 13), Z(l.p[1])); q.userData = l; G.lifts.add(q); discs.push(q); } }

/* ---------- trees, only inside mapped forest and off pistes, roads, lifts and buildings ---------- */
{
  const c = document.createElement('canvas'), k = c.getContext('2d'), R = 2, w = c.width = NX * R, h = c.height = NY * R, sx = w / WX, sy = h / WY;
  const st = (p, m) => { k.lineWidth = m * sx; k.beginPath(); for (let i = 0; i < p.length; i += 2) k[i ? 'lineTo' : 'moveTo'](p[i] * sx, h - p[i + 1] * sy); k.stroke(); };
  pistes.forEach(o => o.segs.forEach(p => st(p, 34))); links.forEach(o => st(o.p, 28)); parks.forEach(o => st(o.p, 34)); lifts.forEach(o => st(o.p, 18)); roads.forEach(o => st(o.p, o.k === 'track' ? 10 : 18));
  k.lineWidth = 14 * sx; for (const o of [...by('bld'), ...areas, ...by('parking')]) { if (!o.p.length) continue; k.beginPath(); for (let i = 0; i < o.p.length; i += 2) k[i ? 'lineTo' : 'moveTo'](o.p[i] * sx, h - o.p[i + 1] * sy); k.closePath(); k.fill(); k.stroke(); }
  const m = k.getImageData(0, 0, w, h).data; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const cells = F.reduce((a, b) => a + b, 0), per = (small ? 20000 : 62000) / cells, spots = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { if (!F[j * NX + i]) continue; let n = per; while (n > 0) { if (rnd() < n) { const x = (i + rnd()) / NX * WX, y = WY - (j + rnd()) / NY * WY; if (m[((((WY - y) * sy) | 0) * w + ((x * sx) | 0)) * 4 + 3] < 60) spots.push([x, y]); } n--; } }
  const geo = new THREE.ConeGeometry(1, 1, 5, 1, true).toNonIndexed(), y = geo.attributes.position, vc = []; geo.computeVertexNormals(); for (let i = 0; i < y.count; i++) vc.push(...(y.getY(i) > 0 ? [1.9, 1.75, 1.8] : [.85, .85, .85])); geo.setAttribute('color', new THREE.Float32BufferAttribute(vc, 3));
  const t = new THREE.InstancedMesh(geo, inShade(new THREE.MeshLambertMaterial({vertexColors:true})), spots.length), T = new THREE.Object3D(), C = new THREE.Color();
  spots.forEach(([x, yy], i) => { const z = 7 + rnd() * 7, r = z * (.24 + rnd() * .08), a = alt(x, yy); T.position.set(X(x), a - BASE + z / 2 - .8, Z(yy)); T.scale.set(r, z, r); T.rotation.y = rnd() * 6; T.updateMatrix(); t.setMatrixAt(i, T.matrix); rnd() < clamp((a - 1650) / 1500, .1, .45) ? C.setRGB(.46, .36, .27) : C.setRGB(.17, .33 + rnd() * .07, .27); t.setColorAt(i, C); });
  t.frustumCulled = false; G.trees.add(t);
}

/*<weather.js>*/
/* ---------- labels ---------- */
const box = $('labels'), L = [];
const label = (cls, html, x, y, up, pr, o, c) => { const e = document.createElement('div'); e.className = 'lb ' + cls; e.innerHTML = html; if (c) e.style.setProperty('--c', c); box.append(e); L.push({e, x, y, up, z:alt(x, y), pr, o, cls:cls.split(' ')[0], w:e.offsetWidth, h:e.offsetHeight}); };
await (document.fonts ? Promise.race([document.fonts.load('600 16px Jost'), new Promise(r => setTimeout(r, 1500))]).catch(() => 0) : 0);
peaks.forEach(o => label('peak' + (o.s ? '' : ' far'), `<b>${fm(o.e)}</b>${esc(o.n)}`, o.x, o.y, 0, o.s ? 100 : 60 + (o.n ? 5 : -30) + o.e / 1000, o));
for (const [n, x, y, p] of [[⟦js.const3⟧, 40]]) label('place', n, x, y, 12, p);
const hpin = '<svg viewBox="0 0 20 18" width="18" height="16"><path d="M10 1L1 9h2.5v8h5v-5h3v5h5V9H19z" fill="#14233a"/></svg>⟦js.fill⟧';
for (const o of lots) label('car' + (/^P\d/.test(o.n) ? '' : ' minor'), /^P\d/.test(o.n) ? `<b>P</b>${esc(o.n.slice(1))}` : '<b>P</b>', o.x, o.y, 3, /^P\d/.test(o.n) ? 78 : 24, o);
for (const o of plugs) label('car minor', '<svg viewBox="0 0 14 18" width="12" height="16"><path d="M8 0L1 10h5l-1 8 8-11H8z" fill="#fff"/></svg>', o.x, o.y, 3, 23, o);
label('home', hpin, home.x, home.y, 26, 998, home); const homeL = L[L.length - 1];
⟦js.length4⟧; L[L.length - 1].free = true;
by('bld').filter(o => o.n && !/caisse|Skipass|Vacherie|Opera|Oratoire/.test(o.n)).forEach(o => label('place', esc(o.n), o.p[0], o.p[1], (o.h || 4) + 3, 12));
lifts.forEach(o => { if (/Chairlift|Gondola⟦js.Gondola⟧/.test(o.k) && by('view').some(v => v.n === o.n)) { const q = o.p.slice(-2); label('view', '<svg viewBox="0 0 26 18" width="26" height="18"><path d="M1 17L9 4l5 7 3-4 8 10z" fill="#fff"/></svg>', q[0], q[1], 14, 62, o); } });
/* what the resorts plan for their lifts: checked by hand on 29 December 2026, with a source each */
const NEXT = ⟦next⟧; NEXT.forEach(q => { q.o = q.lift && lifts.find(o => o.n === q.lift); if (q.o) { q.o.next = q; if (q.off) delete q.o.note; } });
const nextHTML = q => `${esc(q.text)} <a target="_blank" rel="noopener" href="${q.src}">Source: ${esc(q.by)}</a>`;
lifts.forEach(o => { const p = pairs(o.p), a = p[0], b = p[p.length - 1], t = .6; label(o.next && o.next.tag ? 'lift next' : 'lift', o.next && o.next.tag ? `${esc(o.n)}: ${esc(o.next.tag)}` : `${esc(o.n)} ↑ ${fm(o.top)}`, lerp(a[0], b[0], t), lerp(a[1], b[1], t), 12, (o.next && o.next.tag ? 66 : 40) + o.len / 100, o); });
pistes.forEach(o => { const d = dense(pairs(o.main), 10), m = d[(d.length * .42) | 0]; label('piste', esc(o.n), m[0], m[1], 3, 20 + (o.top - o.bot) / 40, o, COL[o.c]); });
/* altitude written on the contour lines: spots are chosen once, clear of pistes and lifts, and a few small texts are reused for those in view */
const LEV = (() => {
  const busy = new Set(), cell = (x, y, q) => Math.round(x / q) * 1e5 + Math.round(y / q), C = [[], [], []], out = [];
  for (const o of [...pistes, ...lifts, ...roads]) for (const p of o.segs || [o.p]) for (const [x, y] of dense(pairs(p), 15)) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) busy.add(cell(x + i * 22, y + j * 22, 22));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let j = 4; j < NY - 4; j += 2) for (let i = 4; i < NX - 4; i++) { const a = H[j * NX + i], b = H[j * NX + i + 1], lo = Math.min(a, b), v = Math.ceil(lo / 50) * 50; if (v > Math.max(a, b) || a === b || Math.abs(a - b) > WX / NX * 1.1) continue; const t = (v - a) / (b - a), x = (i + .5 + t) * WX / NX, y = (1 - (j + .5) / NY) * WY; if (busy.has(cell(x, y, 22))) continue; C[v % 250 === 0 ? 0 : v % 100 === 0 ? 1 : 2].push([x, y, v, rnd()]); }
  C.forEach((c, k) => { const gap = [420, 330, 260][k], seen = new Map(); c.sort((a, b) => a[3] - b[3]); let n = 0; for (const p of c) { const gx = Math.floor(p[0] / gap), gy = Math.floor(p[1] / gap); let ok = true; for (let i = -1; i < 2 && ok; i++) for (let j = -1; j < 2 && ok; j++) for (const q of seen.get((gx + i) * 1e4 + gy + j) || []) if (Math.hypot(q[0] - p[0], q[1] - p[1]) < gap) { ok = false; break; } if (!ok) continue; const g2 = gx * 1e4 + gy; seen.has(g2) ? seen.get(g2).push(p) : seen.set(g2, [p]); out.push({x:p[0], y:p[1], v:p[2], k}); if (++n > 1400) break; } });
  return out; })();
const levFree = []; let levOn = [];
const placeLevels = (used, w, h) => {
  const keep = [], max = w < 600 ? 11 : 30, c = cam.position; if (show.altitude) for (const l of LEV) { const x0 = X(l.x), y0 = (l.v - BASE) * EX, z0 = Z(l.y), d = Math.hypot(c.x - x0, c.y - y0, c.z - z0); if (d > (l.k === 0 ? 15000 : l.k === 1 ? 4200 : 1900)) continue; v3.set(x0, y0, z0).project(cam); if (v3.z > 1) continue;
    const x = (v3.x + 1) / 2 * w - 26, y = (1 - v3.y) / 2 * h - 9; if (x < 4 || y < 4 || x > w - 60 || y > h - 22) continue; const r = [x - 3, y - 1, x + 55, y + 19]; if (used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1])) continue; if (hid(x0, y0 + 5 * EX, z0)) continue;
    used.push([x - 40, y - 34, x + 92, y + 52]); l.px = x; l.py = y; keep.push(l); if (keep.length >= max) break; }
  for (const l of levOn) if (!keep.includes(l)) { l.e.style.visibility = 'hidden'; levFree.push(l.e); l.e = null; }
  for (const l of keep) { if (!l.e) { l.e = levFree.pop(); if (!l.e) { l.e = document.createElement('div'); l.e.className = 'lb lev'; box.prepend(l.e); } l.e.textContent = fm(l.v); l.e.classList.toggle('main', l.k === 0); l.e.style.visibility = 'visible'; } l.e.style.transform = `translate(${l.px.toFixed(1)}px,${l.py.toFixed(1)}px)`; }
  levOn = keep; };
/* tap anywhere: the altitude and slope at that point */
label('spot', '', 0, 0, 0, 998); const spot = L[L.length - 1]; spot.free = spot.off = true;
const steepAt = (x, y) => Math.round(Math.atan(Math.hypot(alt(x + 10, y) - alt(x - 10, y), alt(x, y + 10) - alt(x, y - 10)) / 20) * 57.3);
const snowText = (x, y) => { const a = facingAt(x, y), z = alt(x, y), d = snowDepth(z, a.north), c = snowCover(z, a.north, 0), way = a.m > .09 ? 'Faces ' + ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(a.deg / 45) % 8] + ', ' : ''; const t = c < .3 ? 'little or no snow off-piste' : c < .85 ? 'patchy snow off-piste' : `about ${Math.max(5, Math.round(d / 5) * 5)} cm of snow off-piste`; return way ? way + t : t[0].toUpperCase() + t.slice(1); };
const setSpot = h => { spot.off = !h; sig = ''; if (!h) return; spot.e.innerHTML = `<b>${fm(alt(h.x, h.y))}</b> ${steepAt(h.x, h.y)}° slope<br><small>${snowText(h.x, h.y)}</small>`; Object.assign(spot, {x:h.x, y:h.y, z:alt(h.x, h.y), w:spot.e.offsetWidth, h:spot.e.offsetHeight}); };
const v3 = new THREE.Vector3(), hid = (px, py, pz) => { const c = cam.position; for (let i = 1; i < 60; i++) { const t = i / 60, x = lerp(px, c.x, t), y = lerp(py, c.y, t), z = lerp(pz, c.z, t); if (y > ⟦js.lerp⟧ * EX) return false; if (Math.abs(x) < WX / 2 && Math.abs(z) < WY / 2 && (alt(x + WX / 2, WY / 2 - z) - BASE) * EX > y + 6) return true; } return false; };
let barBox = [290, 64];
const place = () => {
  { let x = 0, y = 0; for (const e of $('bar').children) if (e.offsetWidth) { x = Math.max(x, e.offsetLeft + e.offsetWidth); y = Math.max(y, e.offsetTop + e.offsetHeight); } barBox = [x + 18, y + 18]; }
  const w = stage.clientWidth, h = stage.clientHeight, used = [], dist = cam.position.distanceTo(ctl.target), hits = [];
  if (!$('card').hidden) { const c = $('card'); used.push([c.offsetLeft, c.offsetTop, c.offsetLeft + c.offsetWidth, h]); } used.push([w - 66, 0, w, gpsOk ? 232 : 178], [0, 0, ...barBox]);
  if (w > 760 && !$('key').hidden) used.push([0, h - $('key').offsetHeight - 16, $('key').offsetWidth + 16, h]);
  let np = dist > ⟦js.dist⟧99, bl = dist < 2400;
  for (const l of L) { let k = l.pr; if (l.off) { l.s = 0; continue; } if (roomy && l.cls === 'piste' && l.o.wd) k += 58; if (l.cls === 'piste' && isFav(l.o)) k += 40;
    const vis = l.cls === 'peak' || l.cls === 'home' || l.cls === 'step' || l.free ? true : l.cls === 'view' ? show.lifts && !plan && !away(l.o) && dist < ⟦js.dist2⟧ : l.cls === 'car' ? show.parking && !plan && (l.pr > 50 ? dist < ⟦js.dist3⟧) : l.cls === 'eat' ? show.food && (!plan || trip && trip.target.o === l.o) && dist < 2300 : l.cls === 'wc' ? show.food && (!plan || !!trip) && dist < 3200 : l.cls === 'sign' ? show.roads && dist > 1100 : show.names && (plan && l.o ? false : l.cls === 'piste' ? on[l.o.c] && (!roomy || l.o.wd) && !away(l.o) && !gone(l.o) : l.cls === 'lift' ? show.lifts && !away(l.o) : l.pr > 12 ? true : bl && show.buildings);
    if (l.o && l.o === sel && l.cls !== 'view') k = 999; else if (!vis) { l.s = 0; continue; } l.k = k; hits.push(l); }
  hits.sort((a, b) => b.k - a.k);
  const clash = r => used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1]);
  for (const l of hits) { l.s = 0; const X0 = X(l.x), Y0 = (l.z - BASE + l.up) * EX, Z0 = Z(l.y); v3.set(X0, Y0, Z0).project(cam); if (v3.z > 1) continue;
    const st = l.cls === 'peak' ? 20 : l.cls === 'home' ? 30 : l.cls === 'me' || l.cls === 'steep' || l.cls === 'spot' ? 14 : 4, mx = (v3.x + 1) / 2 * w; let y = (1 - v3.y) / 2 * h - l.h - st, x = mx - l.w / 2, lw = l.w;
    if (l.cls === 'spot' && mx > 0 && mx < w) { const fit = () => clamp(x, 8, Math.max(8, w - lw - (y < (gpsOk ? 235 : 181) ? 74 : 8))), box = () => [x - 4, y - 3, x + lw + 4, y + l.h + 3]; x = fit(); const under = clash(box()), y0 = y, x0 = x; if (under) { y += l.h + st * 2; x = mx - lw / 2; x = fit(); if (clash(box())) { y = y0; x = x0; } } l.e.classList.toggle('under', under && y !== y0); l.e.style.setProperty('--p', clamp(mx - x, 8, lw - 8).toFixed(0) + 'px'); } if (l.cls === 'step') { const tight = x < 4 || x + lw > w - 70 && y < 180 || x + lw > w - 4 || clash([x - 4, y - 3, x + lw + 4, y + l.h + 3]); if (tight !== !!l.mini) { l.mini = tight; l.e.classList.toggle('mini', tight); } if (tight) { lw = 30; x = mx - 15; } }
    if (l.o !== sel && x < 4 || x < -l.w / 2 || y < -4 || x > w - (l.o === sel ? lw / 2 : lw + 4) || y > h) continue;
    if (l.o !== sel && (l.cls === 'piste' && np <= 0 || l.cls === 'lift' && nl <= 0)) continue;
    const r = [x - 4, y - 3, x + lw + 4, y + l.h + 3]; if (l.o !== sel && l.cls !== 'step' && clash(r)) continue; if (!l.free && l.cls !== 'home' && hid(X0, Y0 + 6 * EX, Z0)) continue;
    used.push(r); if (l.cls === 'piste') np--; if (l.cls === 'lift') nl--; l.s = 1; l.r = r; l.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
  placeLevels(used, w, h);
  for (const l of L) { if (l.v !== l.s) { l.e.style.visibility = l.s ? 'visible' : 'hidden'; l.v = l.s; } }
};

/* ---------- camera ---------- */
let fly = null, ski = null, sig = '';
/*<gaze.js>*/
const groundY = (x, z) => (alt(clamp(x + WX / 2, 0, WX), clamp(WY / 2 - z, 0, WY)) - BASE) * EX;
const goto = (x, y, az, el, d, now) => { stopSki(); const w = stage.clientWidth / stage.clientHeight; if (w < 1) d *= 1.25; const a = az * Math.PI / 180, e = el * Math.PI / 180, t = new THREE.Vector3(X(x), groundY(X(x), Z(y)), Z(y)), p = t.clone().add(new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).multiplyScalar(d));
  if (now || calm) { cam.position.copy(p); ctl.target.copy(t); fly = null; } else fly = {p0:cam.position.clone(), t0:ctl.target.clone(), p1:p, t1:t, s:performance.now()}; };
const VIEWS = {'Ski plan':null, '⟦js.null⟧]};
$('views').innerHTML = [...Object.keys(VIEWS).slice(0, 2), 'Weather', ...Object.keys(VIEWS).slice(2)].map(k => `<button data-v="${k}">${k}</button>`).join('');
$('views').onclick = e => { if (e.target.dataset.v) { turnOff(); if (dayView) showDay(''); closeSheet(); closePano(); } if (e.target.dataset.v === 'Parking' && !show.parking) $('layers').querySelector('[data-k=parking]').click(); if (e.target.dataset.v === 'Parking' && plan) { setPlan(null); if (tab === 'Plan') rows(); } if (e.target.dataset.v === 'Weather') { if (plan && !trip && !best) { stopSki(); setPlan(null); } tab = 'Weather'; tabs(); rows(); $('tabs').scrollIntoView({block:'start', behavior:calm ? 'auto' : 'smooth'}); return; } if (e.target.dataset.v === 'Ski plan') { tab = 'Plan'; tabs(); openPlan(...planAt); $('tabs').scrollIntoView({block:'start', behavior:calm ? 'auto' : 'smooth'}); return; } if (e.target.dataset.v === '⟦js.dataset⟧') return pick(home, true); const v = VIEWS[e.target.dataset.v]; if (v) goto(...v); };
$('top').onclick = () => { turnOff(); const t = ctl.target; goto(t.x + WX / 2, WY / 2 - t.z, 180, 89, clamp(cam.position.distanceTo(t), 700, ⟦js.distanceTo⟧)); };
$('ex').onclick = () => { const o = EX; EX = EX === 1 ? 1.5 : EX === 1.5 ? 2 : 1; thinAt.set(1e9, 0, 0); world.scale.y = EX; $('ex').textContent = EX + '×'; $('ex').title = EX === 1 ? 'True scale. Tap to stretch heights' : 'Heights stretched ' + EX + ' times'; ctl.target.y *= EX / o; cam.position.y *= EX / o; };
const focus = o => { let b = [1e9, 1e9, -1e9, -1e9]; if (o.t === 'home') return goto(o.x, o.y, 245, 38, 380); if (o.t === 'parking' || o.t === 'charger' || o.t === 'food' || o.t === 'wc') return goto(o.x, o.y, 215, 45, 620); if (o.t === 'peak') return goto(o.x, o.y, 90 - Math.atan2(⟦js.atan2⟧);
  for (const p of o.segs || [o.p]) for (let i = 0; i < p.length; i += 2) b = [Math.min(b[0], p[i]), Math.min(b[1], p[i + 1]), Math.max(b[2], p[i]), Math.max(b[3], p[i + 1])];
  const m = o.main || o.p, n = m.length, f = o.t === 'piste' ? 1 : -1, az = 90 - Math.atan2((m[n - 1] - m[1]) * f, (m[n - 2] - m[0]) * f) * 57.3;   // look uphill from below
  goto((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, az, 34, Math.max(700, Math.hypot(b[2] - b[0], b[3] - b[1]) * 1.75)); };

/* ---------- ski down ---------- */
const skier = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({color:0xffd21f})); skier.visible = false; scene.add(skier);
const stopSki = () => { stopGaze(); if (!ski) return; ski = null; $('now').hidden = true; skiing = false; paint(); $('read').hidden = true; skier.visible = false; ctl.enabled = true; const b = $('go'); if (b && b.dataset.l) b.textContent = b.dataset.l; if (trip && !sel && plan && plan.loop === trip) setTimeout(() => { if (trip && !sel && !ski) pick(trip, false); }); };
const startSki = o => { turnOff(); fly = null; skiing = true; paint(); const p = dense(pairs(o.main), 10); ski = {p, t:0, T:clamp(o.len / 45, 14, 50), first:true}; ctl.enabled = false; skier.visible = true; const b = $('go'); if (b) b.textContent = 'Stop'; };
const playLoop = () => { fly = null; pickNone(); skiing = true; paint(); const p = [], w = []; plan.loop.steps.forEach((o, i) => { for (const q of dense(pairs(o.p), 10)) { p.push(q); w.push(i); } }); ski = {p, w, t:0, T:clamp(p.length / 7.5, 45, 110), first:true}; ctl.enabled = false; skier.visible = true; $('now').hidden = false; };
const skiAt = u => { const i = clamp(u, 0, ski.p.length - 1.001), k = i | 0, a = ski.p[k], b = ski.p[k + 1], x = lerp(a[0], b[0], i - k), y = lerp(a[1], b[1], i - k); return new THREE.Vector3(X(x), (alt(x, y) - BASE) * EX, Z(y)); };
const stepSki = dt => { ski.t += dt; const n = ski.p.length - 1, u = Math.min(1, ski.t / ski.T) * n, a = skiAt(u), b = skiAt(u + 9), back = skiAt(Math.max(0, u - 4)), d = b.clone().sub(back); d.y = 0; if (d.length() < 1) d.copy(ski.d || d); d.normalize(); ski.d = ski.d ? ski.d.lerp(d, Math.min(1, dt * 1.6)).normalize() : d.clone();
  const p = a.clone().addScaledVector(ski.d, -95); p.y = Math.max(a.y + 48, groundY(p.x, p.z) + 22); const q = a.clone().addScaledVector(ski.d, 60); q.y = lerp(a.y, groundY(q.x, q.z), .6) + 6;
  const k = ski.first ? 1 : Math.min(1, dt * 3); cam.position.lerp(p, k); ctl.target.lerp(q, k); ski.first = false; skier.position.copy(a); skier.position.y += 2; skier.scale.setScalar(2.6);
  if (ski.w) { const i = ski.w[Math.round(u)], o = plan.loop.steps[i]; if (o.k === 'lift') { skier.position.y += 9 * EX; } $('nowt').textContent = `${i + 1} of ${plan.loop.steps.length}: ${o.n}, ${o.k === 'lift' ? (o.dn ? 'riding down' : 'riding up') : NAMES[o.c].toLowerCase() + ', skiing down'}, ${fm(a.y / EX + BASE)}`; $('now').style.setProperty('--c', o.k === 'lift' ? LIFT : COL[o.c]); if (ski.i !== i) { ski.i = i; document.querySelectorAll('#list li').forEach((e, k) => e.classList.toggle('on', k === i)); } }
  const m = $('mark'); if (m) m.setAttribute('transform', `translate(${(u / n * 500).toFixed(1)} 0)`); if (!ski.w) { $('read').hidden = false; $('read').textContent = fm(a.y / EX + BASE); }
  if (ski.t > ski.T) { const w = ski.w; stopSki(); if (w && plan) viewLoop(); } };

/* ---------- what you can see from the top of a lift ---------- */
const views = new Map(by('view').map(v => [v.n, v])), viewOf = o => o && o.t === 'lift' && /Chairlift|Gondola⟦js.Gondola2⟧/.test(o.k) ? views.get(o.n) : null;
const WIND = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], wind = b => WIND[Math.round(b / 45) % 8], kmr = d => (d < 10 ? d.toFixed(1) : Math.round(d)) + ' km';
const seenHTML = o => { const v = viewOf(o); if (!v) return ''; return `<div class="seen"><h3>Highest summits you can see from the top</h3><ol>${v.P.slice(0, 5).map((p, i) => `<li><button data-pk="${i}"><b>${esc(p[0])}</b><span>${fm(p[1])}</span><small>${kmr(p[2])} ${wind(p[3])}</small></button></li>`).join('')}</ol><button class="play" id="panob">See the panorama</button></div>`; };
const pano = {v:null, o:null, L:null, az:330, s:9, sel:-1};
const unpack = v => { const A = {}; 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'.split('').forEach((c, i) => { A[c] = i; }); return v.B.map(q => { const a = new Float32Array(1440).fill(-60); let i = 0, k = 0; while (k < q.length) if (q[k] === '!') { i += A[q[k + 1]] * 64 + A[q[k + 2]]; k += 3; } else { a[i++] = (A[q[k]] * 64 + A[q[k + 1]]) / 50 - 20; k += 2; } return a; }); };
const RIDGE = ['#3f5b52', '#54706d', '#6b8790', '#809db0', '#98b3c9', '#aec6da', '#c1d5e5', '#d0e0ec'], dA = (a, b) => ((a - b) % 360 + 540) % 360 - 180;
const drawPano = () => {
  if (!pano.v) return; const c = $('panoc'), W = $('pano').clientWidth, H = $('pano').clientHeight, D = Math.min(devicePixelRatio || 1, 2); if (c.width !== Math.round(W * D) || c.height !== Math.round(H * D)) { c.width = Math.round(W * D); c.height = Math.round(H * D); } const k = c.getContext('2d'); k.setTransform(D, 0, 0, D, 0, 0);
  const sky = k.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#9cc7ea'); sky.addColorStop(.7, '#eef6fc'); k.fillStyle = sky; k.fillRect(0, 0, W, H);
  const foot = $('panof').offsetHeight + 34, row = 66 + Math.min(190, H * .3), yh = Math.round((H - foot - row) * .68 + row), half = W / 2 / pano.s; let hi = 2; for (let i = Math.floor((pano.az - half) * 4); i <= (pano.az + half) * 4; i++) { const j = (i % 1440 + 1440) % 1440; for (const b of pano.L) if (b[j] > hi) hi = b[j]; }
  pano.sy = pano.sy ? lerp(pano.sy, Math.min(pano.s * 3, (yh - row - 6) / hi), calm || pano.jump ? 1 : .18) : Math.min(pano.s * 3, (yh - row - 6) / hi); pano.jump = false; const sy = pano.sy, X = b => W / 2 + dA(b, pano.az) * pano.s, Y = a => yh - a * sy;
  for (let n = pano.L.length - 1; n >= 0; n--) { const b = pano.L[n]; k.beginPath(); let x = 0; for (let i = Math.floor((pano.az - half) * 4) - 1; i <= (pano.az + half) * 4 + 2; i++) { const j = (i % 1440 + 1440) % 1440; x = W / 2 + (i / 4 - pano.az) * pano.s; const y = Math.min(H + 40, Y(b[j])); k.lineTo(x, y); } k.lineWidth = 1.3; k.strokeStyle = n < 2 ? '#22372f' : n < 5 ? '#4a6478' : '#7390a8'; k.lineJoin = 'round'; k.save(); k.stroke(); k.restore(); k.lineTo(x, H + 50); k.lineTo(-20, H + 50); k.closePath(); k.fillStyle = RIDGE[n]; k.fill(); }
  /* names, highest first, slanted so that they fit side by side */
  const used = [], hits = [], P = pano.v.P, order2 = P.map((p, i) => i).sort((a, b) => (b === pano.sel) - (a === pano.sel) || P[b][1] - P[a][1]); k.textBaseline = 'middle';
  for (const i of order2) { const p = P[i], x = X(p[3]); if (x < 6 || x > W - 6 || used.some(u => Math.abs(u - x) < 21)) continue; const y = Y(p[4]), on2 = i === pano.sel; used.push(x); hits.push([x, i]);
    k.strokeStyle = on2 ? '#d9263a' : '#14233a88'; k.lineWidth = on2 ? 2 : 1; k.beginPath(); k.moveTo(x, y); k.lineTo(x, row); k.stroke(); k.fillStyle = on2 ? '#d9263a' : '#14233a'; k.beginPath(); k.moveTo(x, y - 4); k.lineTo(x - 4, y + 3); k.lineTo(x + 4, y + 3); k.fill();
    k.save(); k.translate(x + 2, row - 4); k.rotate(-Math.PI / 3.4); k.font = `${on2 ? 700 : 600} 15px Jost, Futura, sans-serif`; let t = p[0]; while (k.measureText(t + (t === p[0] ? '' : '…')).width > (row - 66) / .8 - 58) t = t.slice(0, -1); if (t !== p[0]) t += '…'; k.fillText(t, 0, 0); const w = k.measureText(t + ' ').width; k.font = '400 14px Jost, Futura, sans-serif'; k.fillText(p[1].toLocaleString('en-GB') + ' m', w, 0); k.restore(); }
  pano.hits = hits;
  /* compass strip */
  const cy = H - foot + 6; k.fillStyle = '#ffffffd9'; k.fillRect(0, cy - 2, W, 28); k.textAlign = 'center'; k.fillStyle = '#14233a'; for (let b = 0; b < 360; b += 15) { const x = X(b); if (x < -20 || x > W + 20) continue; const main = b % 45 === 0; k.fillRect(x - .5, cy - 2, 1, main ? 7 : 4); k.font = main ? '700 15px Jost, sans-serif' : '400 13px Jost, sans-serif'; if (main || pano.s > 12) k.fillText(main ? WIND[b / 45] : b + '°', x, cy + 15); } k.textAlign = 'left';
};
const panoText = () => { const p = pano.v.P[pano.sel], turn = p ? dA(p[3], pano.az) : 0, far = Math.abs(turn) > $('pano').clientWidth / 2 / pano.s - 2; const hint = !comp.on ? comp.say : comp.head === null ? 'Hold the phone up, as if taking a photo.' : p && far ? `Turn ${turn > 0 ? 'right' : 'left'} to find it.` : 'If the names are off, drag to line them up.', html = `<b>From the top of ${esc(pano.o.n)}, ${fm(pano.v.h)}</b><span>${p ? `${esc(p[0])}: ${fm(p[1])}, ${kmr(p[2])} to the ${wind(p[3])}${p[5] ? '. It only just shows' : ''}` : 'Drag to look around. Tap a name for its distance.'}</span>${hint ? `<span class="hint">${hint}</span>` : ''}`; if (html !== pano.html) $('panot').innerHTML = pano.html = html; document.querySelectorAll('#panol button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.pk === pano.sel)); };
let panoRaf = 0; const panoTo = az => { cancelAnimationFrame(panoRaf); const a = pano.az, d = dA(az, a), t0 = performance.now(); if (calm) { pano.az = az; pano.jump = true; return drawPano(); } const st = now => { const t = clamp((now - t0) / 600, 0, 1), e = t * t * (3 - 2 * t); pano.az = (a + d * e + 360) % 360; drawPano(); if (t < 1 || Math.abs(now - t0) < 1100) panoRaf = requestAnimationFrame(st); }; panoRaf = requestAnimationFrame(st); };
/* the phone's compass: which way the back of the phone looks, corrected from magnetic to true north (+3.2 degrees here) */
const facing = (al, be, ga) => { const r = Math.PI / 180, [ca, sa, cb, sb, cg, sg] = [Math.cos(al * r), Math.sin(al * r), Math.cos(be * r), Math.sin(be * r), Math.cos(ga * r), Math.sin(ga * r)]; let x = -ca * sg - sa * sb * cg, y = -sa * sg + ca * sb * cg; if (Math.abs(cb * cg) > .9) { x = -sa * cb; y = ca * cb; } return (Math.atan2(x, y) / r + 3.2 + 360) % 360; };
const comp = {on:false, ok:LIVE && small && isSecureContext && 'ondeviceorientationabsolute' in window, head:null, off:0, raf:0, t:0, lock:null, say:''};
const onTurn = e => { if (e.alpha === null || e.beta === null || e.gamma === null) return; comp.head = facing(e.alpha, e.beta, e.gamma); };
const compStep = now => { if (!comp.on || !pano.v) return; if (comp.head !== null) { const d = dA(comp.head + comp.off, pano.az); if (Math.abs(d) > .05) { pano.az = (pano.az + d * (calm ? 1 : .14) + 360) % 360; drawPano(); } if (now - comp.t > 250) { comp.t = now; panoText(); } } comp.raf = requestAnimationFrame(compStep); };
const compOff = say => { comp.on = false; comp.say = say || ''; cancelAnimationFrame(comp.raf); clearTimeout(comp.wait); removeEventListener('deviceorientationabsolute', onTurn); if (comp.lock) comp.lock.release().catch(() => 0); comp.lock = null; $('panog').setAttribute('aria-pressed', false); $('panog').textContent = 'Follow phone'; if (pano.v) panoText(); };
const compOn = async () => { cancelAnimationFrame(panoRaf); Object.assign(comp, {on:true, head:null, off:0, t:0, say:''}); addEventListener('deviceorientationabsolute', onTurn); $('panog').setAttribute('aria-pressed', true); $('panog').textContent = 'Stop'; panoText(); comp.raf = requestAnimationFrame(compStep);
  comp.wait = setTimeout(() => { if (comp.on && comp.head === null) compOff('This phone gives no compass reading. Drag to look around.'); }, 3000); try { if (navigator.wakeLock) { const k = await navigator.wakeLock.request('screen'); if (comp.on) comp.lock = k; else k.release(); } } catch (e) {} };
$('panog').hidden = !comp.ok; $('panog').onclick = () => comp.on ? compOff() : compOn();
const openPano = (o, i = 0) => { const v = viewOf(o); if (!v) return; turnOff(); stopSki(); pano.o = o; pano.v = v; pano.L = unpack(v); pano.sel = i; pano.az = v.P[i] ? v.P[i][3] : 330; pano.sy = 0; $('panol').innerHTML = v.P.slice(0, 12).map((p, n) => `<button data-pk="${n}">${esc(p[0])}</button>`).join(''); $('pano').hidden = false; $('panol').scrollLeft = 0; pano.s = clamp($('pano').clientWidth / 55, 7, 14); panoText(); drawPano(); $('panox').focus({preventScroll:true}); if (document.fonts) document.fonts.load('600 15px Jost').then(drawPano).catch(() => 0); };
const closePano = () => { cancelAnimationFrame(panoRaf); $('pano').hidden = true; pano.v = null; comp.say = ''; if (comp.on) compOff(); };
{ const c = $('panoc'), P = new Map(); let went = 0, gap = 0; const zoom = q => { pano.s = clamp(pano.s * q, 3, 60); drawPano(); }, look = i => { pano.sel = i; panoText(); if (comp.on) drawPano(); else panoTo(pano.v.P[i][3]); };
  c.addEventListener('pointerdown', e => { cancelAnimationFrame(panoRaf); if (e.isPrimary) { P.clear(); went = 0; } P.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture(e.pointerId); gap = 0; });
  c.addEventListener('pointermove', e => { const o = P.get(e.pointerId); if (!o) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { went += Math.abs(e.clientX - o[0]) + Math.abs(e.clientY - o[1]); if (comp.on) comp.off = (comp.off - (e.clientX - o[0]) / pano.s) % 360; pano.az = (pano.az - (e.clientX - o[0]) / pano.s + 720) % 360; drawPano(); } else { went = 99; const [a, b] = [...P.values()], g2 = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(g2 / gap); gap = g2; } });
  const up = e => { if (!P.delete(e.pointerId)) return; gap = 0; if (e.type !== 'pointerup' || P.size || went > 14) return; const x = e.clientX - c.getBoundingClientRect().left, h = (pano.hits || []).map(q => [Math.abs(q[0] - x), q[1]]).sort((a, b) => a[0] - b[0])[0]; if (h && h[0] < 26) { pano.sel = h[1]; panoText(); drawPano(); } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { e.preventDefault(); if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { pano.az = (pano.az + e.deltaX / pano.s + 720) % 360; drawPano(); } else zoom(Math.exp(-clamp(e.deltaY, -120, 120) * .003)); }, {passive:false});
  $('panoin').onclick = () => zoom(1.5); $('panoout').onclick = () => zoom(1 / 1.5); $('panox').onclick = closePano; $('panol').onclick = e => { const b = e.target.closest('[data-pk]'); if (b) look(+b.dataset.pk); };
  addEventListener('keydown', e => { if ($('pano').hidden) return; if (e.key === 'Escape') closePano(); const d = {ArrowLeft:-5, ArrowRight:5}[e.key]; if (d) { pano.az = (pano.az + d + 360) % 360; drawPano(); } }); new ResizeObserver(() => { pano.jump = true; drawPano(); }).observe($('pano')); }

const loopPistes = q => q ? pistes.filter(o => q.steps.some(a => a.k === 'ski' && a.n.replace(/,.*$/, '') === o.n)) : [];
const favBtn = o => { const b = $('favb'), v = isFav(o); b.setAttribute('aria-pressed', v); b.textContent = v ? '★ Favourite' : '☆ Add to favourites'; b.onclick = () => star(o); };
const didBtn = o => { const b = $('did'), v = isDone(o); b.setAttribute('aria-pressed', v); b.textContent = v ? `✓ ${o.t === 'lift' ? 'Ridden' : 'Skied'} on ${day((o.t === 'lift' ? rode : done)[o.n])}` : o.t === 'lift' ? 'Mark as ridden' : 'Mark as skied'; b.onclick = () => mark([o], !isDone(o)); };
/* ---------- card and list ---------- */
let moving = false;
/* ---------- where you stay: tapped on the map, or found from an address ---------- */
const homeName = () => home.set && !/^My/.test('⟦js.fill⟧') ? 'My place' : '⟦js.fill⟧', nameHome = () => { const t = homeL.e, b = document.querySelector('#views [data-v="⟦html.data⟧"]'); if (t.lastChild && t.lastChild.nodeType === 3) t.lastChild.textContent = homeName(); if (b) b.textContent = homeName(); homeL.w = homeL.e.offsetWidth || homeL.w; };
const xyOf = c => { const x = (c.longitude - ⟦js.longitude⟧; return [x, y]; }, onMap = p => p[0] > 0 && p[1] > 0 && p[0] < WX && p[1] < WY;
const placeHome = (x, y, q) => {
  home.x = x; home.y = y; home.set = 1; home.q = q || ''; home.⟦js.home2⟧; const b = by('bld').map(o => { const r = pairs(o.p), m = [r.reduce((a, c) => a + c[0], 0) / r.length, r.reduce((a, c) => a + c[1], 0) / r.length]; return {m, d:inside(x, y, r) ? 0 : Math.hypot(m[0] - x, m[1] - y)}; }).sort((a, c) => a.d - c.d)[0]; if (b && b.d < 18) [home.x, home.y] = b.m;
  Object.assign(homeL, {x:home.x, y:home.y, z:alt(home.x, home.y)}); markHome(); nameHome(); find.list = []; find.msg = ''; find.open = false; try { localStorage.setItem('⟦id⟧-home', JSON.stringify({x:home.x, y:home.y, q:home.q})); } catch (e) {} sig = ''; };
const resetHome = () => { for (const k of Object.keys(home)) if (!(k in home0)) delete home[k]; Object.assign(home, home0); try { localStorage.removeItem('⟦id⟧-home'); } catch (e) {} Object.assign(homeL, {x:home.x, y:home.y, z:alt(home.x, home.y)}); markHome(); nameHome(); find.list = []; find.msg = ''; sig = ''; };
/* IGN's address service knows every French house number, OpenStreetMap knows hotels and residences by name, and Austria. Both are asked only when the button is pressed. */
const find = {msg:'', list:[], text:''}, getJson = async u => { const q = await fetch(u, {signal:limit(12000)}); if (!q.ok) throw Error(q.status); return q.json(); };
const findPlace = async text => {
  const town = ⟦towns⟧, sw = [⟦llmin⟧], ne = [⟦llmax⟧], num = /(^|\s)\d+\s*(bis|ter|[a-d])?[\s,]/i.test(text + ' ') && !/^\d{5}\s/.test(text); let failed = 0;
  const ign = async t => (await getJson(`https://data.geopf.fr/geocodage/search?limit=6&lat=${(sw[0] + ne[0]) / 2}&lon=${(sw[1] + ne[1]) / 2}&q=${encodeURIComponent(t)}`)).features.filter(f => f.properties.score > .45 && /^(housenumber|street|locality)$/.test(f.properties.type)).map(f => ({n:f.properties.label, p:xyOf({longitude:f.geometry.coordinates[0], latitude:f.geometry.coordinates[1]}), house:f.properties.type === 'housenumber', s:f.properties.score})).filter(f => onMap(f.p));
  const osm = async t => (await getJson(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&bounded=1&viewbox=${sw[1]},${ne[0]},${ne[1]},${sw[0]}&q=${encodeURIComponent(t)}`)).map(f => ({n:f.display_name.split(', ').slice(0, 3).join(', '), p:xyOf({longitude:+f.lon, latitude:+f.lat}), house:/^\d/.test(f.display_name) || /^(tourism|building|shop|amenity)$/.test(f.category), s:.6})).filter(f => onMap(f.p));
  const safe = p => p.catch(() => { failed++; return []; }); let asked = 1, A = [], [I, O] = await Promise.all([town.length ? (asked++, safe(ign(text))) : [], safe(osm(text))]);
  if (town.length && !I.some(f => f.house)) for (const t of town) { asked++; I.push(...await safe(ign(text + ' ' + t))); if (I.some(f => f.house)) break; }
  A = num ? [...I.filter(f => f.house), ...O.filter(f => f.house), ...I, ...O] : [...O.filter(f => f.house), ...I, ...O]; const out = []; for (const f of A) if (!out.some(o => o.n === f.n || Math.hypot(o.p[0] - f.p[0], o.p[1] - f.p[1]) < 15)) out.push(f);
  if (!out.length && failed === asked) throw Error('no signal'); return {list:out.slice(0, 5), exact:!num || !!out[0] && out[0].house}; };
const homeForm = () => (home.set && !find.open ? '' : LIVE ? `<form id="hf"><input id="ha" type="search" enterkeyhint="search" autocomplete="street-address" maxlength="120" placeholder="Address, hotel or residence" aria-label="Address, hotel or residence" value="${esc(find.text)}"><button class="go" id="hgo">Find</button></form>` : '<p class="hot">Use Move pin to choose the spot on the map. Address search works in the app, not in this Claude version.</p>') + `<p class="hot" id="hm" role="status"${find.msg ? '' : ' hidden'}>${esc(find.msg)}</p>` + (find.list.length ? `<div class="hl">${find.list.map((f, i) => `<button data-h="${i}">${esc(f.n)}</button>`).join('')}</div>` : '') + (home.set && find.open ? '<button class="hr" id="hr">Back to the starting spot</button>' : '') + `<div class="two hb">${LIVE && home.set && !find.open ? '<button id="hn">New address</button>' : ''}<button id="mv">Move pin</button></div>`;
const homeWire = () => { card.classList.toggle('busy', !home.set || find.open || !!find.list.length); if ($('hn')) $('hn').onclick = () => { find.open = true; find.list = []; find.msg = ''; find.text = ''; pick(home, false); $('ha').focus(); };
  card.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { const f = find.list[+b.dataset.h], rest = find.list; placeHome(...f.p, f.n); find.list = rest.filter(q => q !== f); find.msg = find.list.length ? 'Other matches:' : ''; pick(home, true); });
  if ($('hr')) $('hr').onclick = () => { resetHome(); find.text = ''; find.open = false; pick(home, true); };
  if ($('hf')) $('hf').onsubmit = async e => { e.preventDefault(); const t = find.text = $('ha').value.trim(), say = m => { find.msg = m; const p = $('hm'); if (p) { p.textContent = m; p.hidden = !m; } }; if (t.length < 3) return say('Type an address or a name.'); $('hgo').disabled = true; $('ha').blur(); say('Searching…');
    try { const r = await findPlace(t); if (sel !== home || moving) return; if (!r.list.length) { find.list = []; say('Not found on this map. Try the street name alone, or use Move pin.'); } else { placeHome(...r.list[0].p, r.list[0].n); find.list = r.list.slice(1); find.msg = r.exact ? (find.list.length ? 'Other matches:' : '') : 'Only the street was found, not the number. Use Move pin for the exact building.'; return pick(home, true); } } catch (x) { say('Search needs a signal. Use Move pin for now.'); } if ($('hgo')) $('hgo').disabled = false; };
};
if (home.set) nameHome();
const card = $('card'), dl = a => '<dl>' + a.filter(Boolean).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('') + '</dl>';
const pickNone = () => { if (sel) pick(null); };
const pick = (o, move) => { stopSki(); card.classList.remove('slim'); card.classList.toggle('part', isTrip(o)); stage.classList.toggle('big', stage.clientWidth > 860); card.scrollTop = 0; if (typeof closePano === 'function' && pano.v) closePano(); moving = false; setSpot(null); sel = o; for (let i = L.length - 1; i >= 0; i--) if (L[i].cls === 'steep') { L[i].e.remove(); L.splice(i, 1); } if (o && o.t === 'piste') { label('steep', `Steepest: ${o.max}%`, o.sx, o.sy, 2, 997, null, heat(o.max)); L[L.length - 1].free = true; } paint(); L.forEach(l => l.e.classList.toggle('sel', !!o && l.o === o)); document.querySelectorAll('.row').forEach(r => r.classList.toggle('on', !!o && all[r.dataset.i] === o)); card.hidden = !o; if (!o) return;
  const head = (n, s, b = '') => `<header><div><h2>${esc(n)}</h2><p>${s}</p></div><div class="act">${b}<button id="x">Close</button></div></header>`;
  if (o.t === 'piste') { const p = dense(pairs(o.main), 10).map(q => alt(...q)), a = Math.min(...p) - 12, b = Math.max(...p) + 12, pt = p.map((z, i) => `${(i / (p.length - 1) * 500).toFixed(1)},${(70 - (z - a) / (b - a) * 66).toFixed(1)}`).join(' '), pts = pt.split(' '), hot = p.map((z, i) => i < p.length - 1 && (p[Math.max(0, i - 3)] - p[Math.min(p.length - 1, i + 3)]) / ((Math.min(p.length - 1, i + 3) - Math.max(0, i - 3)) * 10) >= .4 ? `<path d="M${pts[i].replace(',', ' ')}L${pts[i + 1].replace(',', ' ')}" stroke="#ff7a00" stroke-width="7" vector-effect="non-scaling-stroke"/>` : '').join('');
    card.style.setProperty('--c', COL[o.c]); card.innerHTML = head(o.n, `${NAMES[o.c]} piste⟦js.piste2⟧, ${fm(o.top)} to ${fm(o.bot)}`, '<button class="go" id="go" data-l="Ski down">Ski down</button>') + dl([['Vertical', fm(o.top - o.bot)], ['Length', km(o.len)], ['Average slope', o.avg + '%'], ['Room to turn', roomText(o)], ['Steepest 60 m', `${o.max}% (${deg(o.max)})`], o.o40 > 0 && ['Above 40%', `${o.o40} m`], o.extra > 60 && ['Variants', '+ ' + km(o.extra)], ['Status', stText(o) + (o.st === 1 && o.gr === 0 ? ', not groomed' : '')], ['Getting there', o.dr ? 'Needs a drag lift' : 'No drag lift needed']]) + `<svg viewBox="0 0 500 72" preserveAspectRatio="none" role="img" aria-label="Height profile"><polygon points="0,72 ${pt} 500,72" fill="${COL[o.c]}" opacity=".18"/><polyline points="${pt}" fill="none" stroke="${COL[o.c]}" stroke-width="3" vector-effect="non-scaling-stroke"/>${hot}<path id="mark" d="M0 0V72" stroke="#14233a" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>` + (hot ? '<p class="hot">Orange: steeper than 40%</p>' : '') + (o.note ? `<p class="hot">${esc(o.note)}</p>` : '') + `<div id="sunc">${sunCard(o)}</div><div id="snoc">${snowCard(o)}</div>` + '<div class="two"><button id="did"></button><button id="favb"></button></div><button class="wide1" id="wh">Way home from the bottom</button>'; didBtn(o); favBtn(o); $('wh').onclick = () => { const N = getNet(), i = N.low.get(o); showWay({x:N.x[i], y:N.y[i], n:'the bottom of ' + o.n}, {what:'home', x:home.x, y:home.y, n:homeName()}); };
    $('go').onclick = () => ski ? stopSki() : startSki(o);
  } else if (o.t === 'route') { card.style.setProperty('--c', '#0b7a43'); card.innerHTML = head('Drive to ⟦js.Drive⟧ valley', '<button class="go" id="go" data-l="Drive down">Drive down</button>') + dl([['Distance', o.km + ' km'], ['Driving time', `about ${⟦js.about⟧], ['Shown here', 'first ' + km(o.len)]]); $('go').onclick = () => ski ? stopSki() : startSki(o);
  } else if (o.t === 'home') { card.style.setProperty('--c', '#ffc400'); const near = (a, f) => a.map(q => [q.n, f(q)]).sort((x, y) => x[1] - y[1])[0], P = near(pistes, q => Math.min(...q.segs.map(s => Math.min(...dense(pairs(s), 10).map(c => Math.hypot(c[0] - o.x, c[1] - o.y)))))), F2 = near(lifts.filter(q => !away(q)⟦js.away⟧), q => Math.hypot(q.p[0] - o.x, q.p[1] - o.y)), t = d => `${esc(d[0])}, ${fm(Math.round(d[1] / 10) * 10)}`;
    card.innerHTML = head('⟦js.head⟧ 'Placed by you in this browser⟦js.browser⟧.'}`).replace(/<h2>[^<]*<\/h2>(<p>[\s\S]*?<\/p>)?/, m => home.set ? `<h2>${homeName()}</h2><p>${home.q ? esc(home.q) + '. ' : ''}Saved on this device only.</p>` : m) + homeForm() + dl([['Altitude', fm(alt(o.x, o.y))], ['Nearest piste', t(P)], ['Nearest lift', t(F2)⟦js.lift⟧]]).replace('<dl>', '<dl class="hs">'); $('mv').onclick = () => { moving = true; card.innerHTML = head('Tap where you stay', 'Zoom in first to pick the right building.').replace('id="x">Close', 'id="mvx">Cancel'); $('mvx').onclick = () => pick(home, true); }; homeWire();
  } else if (o.t === 'parking' || o.t === 'charger') { card.style.setProperty('--c', '#0b57b7'); const d = q => Math.hypot(q[0] - o.x, q[1] - o.y), up = lifts.filter(q => q.k !== '⟦js.filter⟧ && !away(q)).map(q => [q, d(q.p)]).sort((a, b) => a[1] - b[1])[0], lat = (⟦js.sort⟧).toFixed(5);
    card.innerHTML = head(/^P\d/.test(o.n) ? 'Parking ' + o.n : o.n, esc(o.near)) + dl([o.t === 'parking' && ['Price', o.free ? 'Free' : ⟦js.Free⟧'Not listed'], ['Nearest lift', `${esc(up[0].n)}, ${fm(Math.round(up[1] / 10) * 10)}`], ['From ⟦js.From⟧', fm(Math.round(d([home.x, home.y]) / 10) * 10)], o.surf && ['Surface', o.surf], o.ev && ['Car charging', esc(o.ev)]]) + `<p class="hot"><a target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}">Directions in Google Maps</a>. Distances are straight lines.</p>`;
  } else if (o.t === 'lift') { card.style.setProperty('--c', '#6a2bd0'); card.innerHTML = head(o.n, `${o.fast ? 'Fast detachable chairlift' : o.k}, ${fm(o.bot)} to ${fm(o.top)}`) + dl([['Vertical', fm(o.top - o.bot)], ['Length', km(o.len)], o.occ && [⟦js.Length⟧ ? 'Per cabin' : 'Per chair', o.occ + ' people'], o.cap && ['Capacity', o.cap.toLocaleString('en-GB') + ' an hour'], ['Status', stText(o)]]) + (o.note ? `<p>${esc(o.note)}</p>` : '') + (o.next ? `<p class="nx"><b>${o.next.off && o.st == null ? 'Not in this winter’s bulletin. New lift ' : ''}${esc(o.next.when)}.</b> ${nextHTML(o.next)}</p>` : '') + '<div class="two"><button id="did"></button></div>' + seenHTML(o); didBtn(o);
    const pb = $('panob'); if (pb) { pb.onclick = () => openPano(o); card.querySelectorAll('[data-pk]').forEach(b => { b.onclick = () => openPano(o, +b.dataset.pk); }); }
  } else { card.style.setProperty('--c', '#14233a'); card.innerHTML = head(o.n || 'Unnamed summit', o.k === 'peak' ? 'Summit' : 'Pass') + dl([['Altitude', fm(o.e)], ['Above ⟦js.Above⟧)]]); }
  if (o.t === 'trip') tripCard(o); else if (o.t === 'best') bestCard(o); else if (o.t === 'aim') aimCard(o); else if (o.t === 'food' || o.t === 'wc') eatCard(o, head); $('x').onclick = () => { clearInterval(hope); if (o.t === 'trip' && best) { trip = null; bestOnMap(); return pick(best, false); } if (isTrip(o)) { endTrip(); return pick(null); } pick(trip || best || null, false); }; if (move) focus(o); };
const all = [...pistes, ...lifts, ...peaks, ...eats, ...wcs]; let tab = 'Pistes', planAt = [0, -1], order = 'steep';
const deg = p => Math.round(Math.atan(p / 100) * 57.3) + '°', heat = p => p >= 40 ? '#c2185b' : p >= 30 ? '#e07a00' : '#4a7d9c';
/* ---------- ski plan ---------- */
let plans = by('plan').filter(p => !p.nd); const hm = m => m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''), clock = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const HALO = ['#ffd21f', '#ff9a3d', '#35d0dc', '#ff8fd0', '#b4e45a'], setPlan = (loop, whole) => { for (let i = L.length - 1; i >= 0; i--) if (L[i].cls === 'step') { L[i].e.remove(); L.splice(i, 1); } plan = loop || whole ? {loop, all:whole || [loop]} : null; if (plan && !(loop && loop.t === 'trip') && !(whole && whole.mine)) { const c = isTrip(sel); trip = best = aim = null; spotAt(null); if (c) pick(null); } $('app').classList.toggle('plan', !!plan); paint(); sig = '';
  if (whole) whole.forEach((o, i) => { const q = o.steps.find(a => a.k === 'ski' && (o.lab ? a.n === o.lab : o.n.includes(a.n))) || o.steps[0], d = dense(pairs(q.p), 10), m = d[(d.length * .5) | 0]; label('step whole', `<b>${i + 1}</b><span> ${esc(o.n.replace(/^(The|One proper red:) |,.*$/g, ''))}</span>`, m[0], m[1], 4, 300 - i, null, HALO[i % HALO.length]); const e = L[L.length - 1]; e.free = true; e.go = o; });
  if (loop) loop.steps.forEach((o, i) => { const d = dense(pairs(o.p), 10), twin = loop.steps.filter(q => q.n === o.n), m = d[(d.length * (o.k === 'lift' ? .55 : twin.length > 1 ? (twin[0] === o ? .82 : .22) : .5)) | 0]; label('step', `<b>${i + 1}</b><span> ${esc(o.n)}${o.k === 'lift' ? (o.dn ? ' ↓' : ' ↑') : ''}</span>`, m[0], m[1], o.k === 'lift' ? 14 : 4, 300 - i, null, o.k === 'lift' ? LIFT : COL[o.c]); const q = L[L.length - 1]; q.free = true; q.ref = (o.k === 'lift' ? lifts : pistes).find(a => o.n === a.n || o.n.startsWith(a.n + ',')); }); };
const viewLoop = () => { const slim2 = (trip || best) && stage.clientWidth < 760; let b = [1e9, 1e9, -1e9, -1e9]; for (const o of plan.loop ? plan.loop.steps : plan.all.flatMap(q => q.steps)) for (let i = 0; i < o.p.length; i += 2) b = [Math.min(b[0], o.p[i]), Math.min(b[1], o.p[i + 1]), Math.max(b[2], o.p[i]), Math.max(b[3], o.p[i + 1])]; const az = plan.loop ? plan.loop.az : 350, D = Math.max(1500, Math.hypot(b[2] - b[0], b[3] - b[1]) * (slim2 ? 2.15 : 1.55)), push = slim2 ? D * -.21 : stage.clientWidth < 600 ? D * .13 : 0; const ra = az * Math.PI / 180, lat = (trip || best) && stage.clientWidth > 860 ? D * .17 : 0; goto((b[0] + b[2]) / 2 - Math.sin(ra) * push + Math.cos(ra) * lat, (b[1] + b[3]) / 2 - Math.cos(ra) * push - Math.sin(ra) * lat, az, slim2 ? 62 : plan.loop ? 42 : 48, D); };
const toTabs = () => { const a = document.querySelector('aside'), t = $('list').offsetTop - $('tabs').offsetHeight - $('q').offsetHeight; if (a.scrollTop > t) a.scrollTop = Math.max(0, $('layers').offsetTop + $('layers').offsetHeight - a.offsetTop); };
const loopsOf = i => plans[i].parts.filter(o => o.steps), openPlan = (i, k) => { const all = loopsOf(i); if (k < 0 && all.length === 1) k = plans[i].parts.indexOf(all[0]); planAt = [i, k]; pickNone(); stopSki(); if (k < 0) setPlan(null, all); else setPlan(plans[i].parts[k]); viewLoop(); rows(); };
const stepOf = s => (s.k === 'lift' ? lifts : pistes).find(a => s.n === a.n || s.n.startsWith(a.n + ',')), closedIn = o => bul.old ? [] : [...new Set((o.steps || []).map(stepOf).filter(a => a && a.st !== 1⟦js.filter2⟧))];
const planHTML = () => { const [i, k] = planAt, P = plans[i]; let t = P.start ? P.start.split(':')[0] * 60 + +P.start.split(':')[1] : 0;
  return `<div class="dur">${plans.map((p, n) => `<button data-p="${n}" aria-pressed="${n === i}">${p.n}</button>`).join('')}</div><p class="sum">${P.start ? `${clock(t)} to ${clock(t + P.min)}` : `About ${hm(P.min)}`}, starting and ending ⟦js.ending⟧. ${loopsOf(i).length === 1 ? '1 loop' : loopsOf(i).length + ` ${P.w || 'loop'}s`}, ${loopsOf(i).reduce((a, o) => a + o.km, 0).toFixed(1)} km of skiing.${calmLifts ? ' No tire-fesses.' : ''}</p>` + (loopsOf(i).length > 1 ? (k < 0 ? '<p class="note">The map shows the whole plan. Tap a ' + (P.w || 'loop') + ' for its steps.</p>' : '<button class="plainb" data-l="-1">Show the whole plan</button>') : '') + P.parts.map((o, n) => { const at = P.start ? `<time>${clock(t)}</time>` : ''; t += o.min; if (o.stop) return `<p class="stop">${at}<span>${esc(o.stop)}</span><small>${hm(o.min)}</small></p>`; const a = plan && n === k;
    return `<section class="loop${a ? ' on' : ''}"><button class="lh" data-l="${n}" aria-expanded="${!!a}">${at}${loopsOf(i).length > 1 ? `<i style="--c:${HALO[loopsOf(i).indexOf(o) % HALO.length]}">${loopsOf(i).indexOf(o) + 1}</i>` : ''}<b>${esc(o.n)}${o.steps.some(q => q.kind === 'Drag lift') ? ' <em class="tf">tire-fesses</em>' : ''}${closedIn(o).length ? ` <em>${closedIn(o).length} closed</em>` : ''}</b><small>${hm(o.min)}</small></button>` + (a ? (closedIn(o).length ? `<p class="warn">Closed now: ${closedIn(o).map(q => esc(q.n)).join(', ')}. Pick another ${P.w ? 'plan' : 'loop'}.</p>` : '') + `<p>${esc(o.d)}</p><ol>${o.steps.map(s => `<li style="--c:${s.k === 'lift' ? LIFT : COL[s.c]}"><b>${esc(s.n)}</b><small>${s.k === 'lift' ? `${s.kind} up to ${fm(s.top)}` : `${NAMES[s.c]}, down ${fm(s.top - s.bot)}, ${km(s.len)}, steepest ${s.mx}%`}, ${s.min} min</small>${s.tip ? `<small>${esc(s.tip)}</small>` : ''}</li>`).join('')}</ol><p>${o.km} km of skiing, ${fm(o.drop)} of descent.</p><button class="play" id="play">Fly through this ${P.w || 'loop'}</button><button id="didloop">${loopPistes(o).every(isDone) ? '✓ Pistes ticked. Tap to undo' : 'Tick these ' + loopPistes(o).length + ' pistes as skied'}</button>` : '') + '</section>'; }).join('')
    + `<p class="note">${bul.old ? `The last bulletin here is from ${bul.when}, so it is out of date.` : P.parts.some(o => closedIn(o).length) ? `Some of this plan is closed in the bulletin of ${bul.when}.` : ⟦js.when⟧`Every lift and piste here is open or due to open in the bulletin of ${bul.when}.`} ⟦js.when2⟧<a href="⟦js.station⟧.</p><p class="note">Times are estimates for a child who already skis blues: 8 km/h on greens and blues with stops, 6 km/h on reds, and a 6-minute queue at each lift.</p>`; };
/* ---------- resort map: the resort's own PDF, added once by the viewer and kept only on this device ---------- */
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/', sheet = {rec:null, busy:'', x:0, y:0, k:1, fit:1, w:0, h:0};
const store = (mode, fn) => new Promise((ok, no) => { const q = indexedDB.open('⟦id⟧-map', 1); q.onupgradeneeded = () => q.result.createObjectStore('map'); q.onerror = () => no(q.error); q.onsuccess = () => { const d = q.result, t = d.transaction('map', mode), w = fn(t.objectStore('map')); t.oncomplete = () => { ok(w.result); d.close(); }; t.onerror = t.onabort = () => { no(t.error); d.close(); }; }; });
const drawPage = async (blob, page) => {
  const L2 = await import(PDFJS + 'legacy/build/pdf.min.mjs'), url = URL.createObjectURL(new Blob([`import "${PDFJS}legacy/build/pdf.worker.min.mjs";`], {type:'text/javascript'})), port = new Worker(url, {type:'module'}); L2.GlobalWorkerOptions.workerPort = port;
  try { const doc = await L2.getDocument({data:await blob.arrayBuffer(), isEvalSupported:false, standardFontDataUrl:PDFJS + 'standard_fonts/', cMapUrl:PDFJS + 'cmaps/', cMapPacked:true}).promise, n = doc.numPages, at = clamp(page || (n > 30 ? 4 : 1), 1, n), p = await doc.getPage(at), v = p.getViewport({scale:1}), z = Math.min(6000 / Math.max(v.width, v.height), Math.sqrt(16e6 / (v.width * v.height)));
    const vp = p.getViewport({scale:z}), c = document.createElement('canvas'); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height); await p.render({canvasContext:c.getContext('2d'), viewport:vp}).promise; const img = await new Promise(ok => c.toBlob(ok, 'image/webp', .9)); c.width = c.height = 0; await doc.destroy(); return {img, pages:n, page:at}; }
  finally { port.terminate(); URL.revokeObjectURL(url); } };
const addMap = async (file, page) => {
  const name = file.name || (sheet.rec && sheet.rec.name) || 'Map'; sheet.busy = 'Opening the map…'; rows();
  try { const pdf = /pdf/.test(file.type) || /\.pdf$/i.test(name), got = pdf ? await drawPage(file, page) : /^image\/(png|jpe?g|webp)$/.test(file.type) ? {img:file, pages:1, page:1} : null; if (!got || !got.img) throw 0;
    sheet.rec = {name, file, ...got}; sheet.busy = ''; try { await store('readwrite', t => t.put(sheet.rec, 'map')); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => 0); } catch (e) { sheet.busy = 'The map is open, but this browser would not save it for next time.'; } if (tab === 'PDF map') { rows(); openSheet(); } }
  catch (e) { sheet.busy = navigator.onLine === false ? 'You need a connection the first time a PDF is added.' : 'That file could not be opened. Choose the PDF, or a PNG or JPEG picture of the map.'; rows(); } };
const move = () => { const W = stage.clientWidth, H2 = stage.clientHeight, w = sheet.w * sheet.k, h = sheet.h * sheet.k; sheet.x = w <= W ? (W - w) / 2 : clamp(sheet.x, W - w, 0); sheet.y = h <= H2 ? (H2 - h) / 2 : clamp(sheet.y, H2 - h, 0); $('paper').style.transform = `translate(${sheet.x}px,${sheet.y}px) scale(${sheet.k})`; };
const zoomAt = (k, cx, cy) => { k = clamp(k, sheet.fit, Math.max(sheet.fit * 12, 1.5)); const q = k / sheet.k; sheet.x = cx - (cx - sheet.x) * q; sheet.y = cy - (cy - sheet.y) * q; sheet.k = k; move(); };
const fitSheet = () => { if (!sheet.w) return; const f = Math.min(stage.clientWidth / sheet.w, stage.clientHeight / sheet.h), was = sheet.k / sheet.fit; sheet.fit = f; sheet.k = f * clamp(was || 1, 1, 12); move(); };
const openSheet = () => { if (!sheet.rec) return; const i = $('paper'), u = URL.createObjectURL(sheet.rec.img); i.onload = () => { sheet.w = i.naturalWidth; sheet.h = i.naturalHeight; i.style.width = sheet.w + 'px'; i.style.height = sheet.h + 'px'; sheet.fit = sheet.k = 1e-6; fitSheet(); sheet.k = sheet.fit; move(); URL.revokeObjectURL(u); }; i.src = u; stopSki(); $('sheet').hidden = false; };
const closeSheet = () => { $('sheet').hidden = true; $('paper').removeAttribute('src'); };
const mapHTML = () => { const o = sheet.rec, pick2 = t => `<label class="play file">${t}<input type="file" id="mapfile" accept="application/pdf,image/png,image/jpeg,image/webp"></label>`;
  return (sheet.busy ? `<p class="sum">${esc(sheet.busy)}</p>` : '') + (o ? `<p class="sum">${esc(o.name)}</p><button class="play" id="mapopen">Show the map</button>${o.pages > 1 ? `<label class="pg">Page <select id="mappage">${Array.from({length:o.pages}, (e, i) => `<option${i + 1 === o.page ? ' selected' : ''}>${i + 1}</option>`).join('')}</select> of ${o.pages}</label>` : ''}<p class="note">Saved on this device only, so it opens without signal.</p>${pick2('Replace it')}<button class="plainb" id="mapdel">Remove it</button>`
    : `<p class="sum">Keep the resort’s own piste map here. You add it once.</p><ol class="how"><li>Download the map: <a target="_blank" rel="noopener" href="https://⟦js.https⟧.</li><li>Come back here and choose the file you downloaded.</li></ol>${pick2('Choose the file')}<p class="note">The file stays on this device. Nothing is uploaded.</p>`); };
store('readonly', t => t.get('map')).then(v => { if (v && v.img) { sheet.rec = v; if (tab === 'PDF map') { rows(); openSheet(); } } }).catch(() => 0);
{ const el = $('sheet'), P = new Map(); let gap = 0, tapT = 0, went = 0; const at = e => { const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; if (e.isPrimary) { P.clear(); went = 0; } P.set(e.pointerId, at(e)); el.setPointerCapture(e.pointerId); gap = 0; });
  el.addEventListener('pointermove', e => { const o = P.get(e.pointerId); if (!o) return; const n = at(e); P.set(e.pointerId, n); if (P.size === 1) { went += Math.hypot(n[0] - o[0], n[1] - o[1]); sheet.x += n[0] - o[0]; sheet.y += n[1] - o[1]; move(); } else if (P.size === 2) { went = 99; const [a, b] = [...P.values()], g2 = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (gap) { sheet.x += m[0] - gap[1]; sheet.y += m[1] - gap[2]; zoomAt(sheet.k * g2 / gap[0], m[0], m[1]); } gap = [g2, ...m]; } });
  const up = e => { if (!P.delete(e.pointerId)) return; gap = 0; if (e.type === 'pointerup' && !P.size && went < 12) { const n = performance.now(), m = at(e); if (n - tapT < 320) { zoomAt(sheet.k > sheet.fit * 1.5 ? sheet.fit : sheet.fit * 4, m[0], m[1]); tapT = 0; } else tapT = n; } }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); const m = at(e); zoomAt(sheet.k * Math.exp(-clamp(e.deltaY, -120, 120) * (e.ctrlKey ? .01 : .003)), m[0], m[1]); }, {passive:false});
  $('sheetx').onclick = closeSheet; $('sheetin').onclick = () => zoomAt(sheet.k * 1.6, stage.clientWidth / 2, stage.clientHeight / 2); $('sheetout').onclick = () => zoomAt(sheet.k / 1.6, stage.clientWidth / 2, stage.clientHeight / 2);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !el.hidden) closeSheet(); }); new ResizeObserver(fitSheet).observe(stage); }
$('list').addEventListener('change', e => { if (e.target.id === 'mapfile' && e.target.files[0]) addMap(e.target.files[0]); if (e.target.id === 'mappage') addMap(sheet.rec.file, +e.target.value); });
$('list').addEventListener('click', e => { if (e.target.id === 'mapopen') openSheet(); if (e.target.id === 'mapdel') { closeSheet(); sheet.rec = null; sheet.busy = ''; store('readwrite', t => t.delete('map')).catch(() => 0); rows(); } });

/* share done, in whole percent: 100 only when all are done, never 0 once one is */
const pct = (n, t) => n >= t ? 100 : n ? Math.min(99, Math.max(1, Math.round(n / t * 100))) : 0;
/* the same for the pistes open, or due to open, in the bulletin. None when that bulletin is out of date or opens nothing */
const openDone = () => { const A = bul.old ? [] : pistes.filter(o => o.st === 1), n = A.filter(isDone).length; return {n, t:A.length, p:A.length ? pct(n, A.length) : 0, why:bul.old ? 'Open pistes: waiting for today’s bulletin.' : 'No piste is open in this bulletin.'}; };
const pctText = () => { const n = nDone(), t = pistes.length, p = pct(n, t), o = openDone(); $('pct').innerHTML = `<b>${p}%</b><span>${n === t ? `All ${t} pistes skied. Bravo!` : `of all pistes skied, ${n} of ${t}`}</span><u><i style="width:${p}%"></i></u>` + (o.t ? `<b class="op">${o.p}%</b><span>${o.n === o.t ? `All ${o.t} open pistes skied. Bravo!` : `of open pistes skied, ${o.n} of ${o.t}`}</span><u><i style="width:${o.p}%"></i></u>` : `<span class="no">${o.why}</span>`); $('pct').onclick = () => { $('tabs').querySelector('[data-t=Pistes]').click(); toList(); }; };
const toList = () => { const a = document.querySelector('aside'); a.scrollTop = Math.max(0, $('layers').offsetTop + $('layers').offsetHeight - a.offsetTop); };
const nDone = () => pistes.filter(isDone).length, day = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', {day:'numeric', month:'long'});
const doneHTML = () => { const n = nDone(); return `<div class="tally"><p><b>${pct(n, pistes.length)}%</b> of all pistes skied, ${n} of ${pistes.length}</p>${(q => q.t ? `<p><b>${q.p}%</b> of open pistes skied, ${q.n} of ${q.t}</p>` : `<p>${q.why}</p>`)(openDone())}</div><div class="pcs">${Object.keys(COL).filter(c => pistes.some(o => o.c === c)).map(c => { const A = pistes.filter(o => o.c === c), d = A.filter(isDone).length, p = pct(d, A.length); return `<div style="--c:${COL[c]}"><b>${p}%</b><u><i style="width:${p}%"></i></u><small>${NAMES[c]}, <span style="white-space:nowrap">${d} of ${A.length}</span></small></div>`; }).join('')}</div>` + (n ? '' : '<p class="note">Tick the box beside each piste you have skied.</p>'); };
const none = () => doneHTML() + (favOnly && !$('q').value ? `<p>${pistes.some(isFav) ? 'None of your favourites match the other switches.' : 'No favourites yet. Switch off Favourites, then tap the star beside a piste.'}</p>` : leftOnly && !$('q').value ? '<p>Nothing left to do here. Bravo!</p>' : `<p>Nothing with that name here. Try another tab${leftOnly ? ', or switch off Left to do' : ''}.</p>`);
/* ---------- weather and snow ---------- */
const WEATHER = ⟦weather⟧;
const when = iso => new Date(iso).toLocaleDateString('en-GB', {timeZone:'Europe/Paris', weekday:'long', day:'numeric', month:'long'});
const weatherHTML = () => { const a = (u, t) => `<a class="go2" target="_blank" rel="noopener" href="${u}">${t}</a>`, late = Date.now() > Date.parse(snow.until) + 36e5 * 6, R = snow.risk && Date.now() < Date.parse(snow.riskUntil) ? snow.risk : null;
  const riskText = `${R ? R.map(v => `<b>${v.v} of 5</b>${v.from ? ` above ${fm(v.from)}` : v.to ? ` below ${fm(v.to)}` : ''}`).join(', ') + `, until ${new Date(snow.riskUntil).toLocaleTimeString('en-GB', {timeZone:'Europe/Paris', hour:'2-digit', minute:'2-digit'})} on ${when(snow.riskUntil)}.` : 'Today’s figure is not loaded. Read the official bulletin.'}`;
  const live = wxFresh() ? `<h2>${off ? 'On the mountain at ' + hhmm(wq.at) : 'Now on the mountain'}</h2>${wxTable()}` : '';
  if (WEATHER.at) return live + `<h2>Forecast</h2>${WEATHER.links.map(l => a(l[1], esc(l[0]))).join('')}
    <h2>Snow depth, ${esc(WEATHER.massif)}</h2><table class="snow"><tr><th>Where</th><th>Depth</th></tr><tr><td>Mountain, ${fm(ZS[2])}</td><td>${snow.n[2]} cm</td></tr><tr><td>Valley, ${fm(ZS[0])}</td><td>${snow.n[0]} cm</td></tr></table>
    <p class="note">${late ? '<b>Older figures.</b> ' : ''}From the resort, ${when(snow.until)}. It gives one depth for the mountain and one for the valley, with no difference between north and south slopes, so the snow drawn on this map is rougher than for the French resorts. Off the pistes there can be much less.</p>
    <h2>Avalanche risk off-piste</h2><p>${riskText}</p>${a(WEATHER.avalanche, 'Official avalanche bulletin')}<p class="note">Risk: Avalanche Warning Service Salzburg, by way of avalanche.report. Area: Pongau Grass Mountains.</p>`;
  return live + `<h2>Météo-France forecast</h2>${WEATHER.links.map(l => a(l[1], esc(l[0]))).join('')}
    <h2>Snow off-piste, ${esc(WEATHER.massif)}</h2><table class="snow"><tr><th>Altitude</th><th>North slopes</th><th>South slopes</th></tr>${[2, 1, 0].map(i => `<tr><td>${fm(1500 + i * 500)}</td><td>${snow.n[i]} cm</td><td>${snow.s[i]} cm</td></tr>`).join('')}</table>
    ${snow.limits ? `<p class="note" lang="fr">« ${esc(snow.limits)} »</p>` : ''}<p class="note">${late ? '<b>Older bulletin.</b> ' : ''}Météo-France, bulletin for ${when(snow.until)}. The map draws the snow from these figures: white where the ground is covered, brown where it is bare. Pistes are groomed and often have more.</p>
    <h2>Avalanche risk off-piste</h2><p>${riskText}</p>${a(WEATHER.avalanche, 'Official avalanche bulletin')}<p class="note">Snow depths: Météo-France, by way of Alti-Mag. Risk and snow limits: Météo-France, by way of avalanche.report.</p>`; };
let nextOpen = false; $('list').addEventListener('toggle', e => { if (e.target.className === 'next') nextOpen = e.target.open; }, true);
const rows = () => { $('q').hidden = tab === 'Plan' || tab === 'PDF map' || tab === 'Weather'; if (tab === 'Weather') { $('list').innerHTML = weatherHTML(); return; } if (tab === 'PDF map') { $('list').innerHTML = mapHTML(); return; } if (tab === 'Plan') { $('list').innerHTML = planHTML(); return; } const q = $('q').value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), ok = o => o.n && o.n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q);
  const row = (o, c, t) => (o.t === 'piste' || o.t === 'lift' ? `<div class="rw${o.t === 'lift' ? ' rl' : ''}"><button class="tick" data-d="${all.indexOf(o)}" aria-pressed="${isDone(o)}" aria-label="${esc(o.n)}: ${o.t === 'lift' ? 'ridden' : 'skied'}"></button>` : '') + `<button class="row${o === sel ? ' on' : ''}" data-i="${all.indexOf(o)}"><i style="--c:${c}"></i><span>${esc(o.n)}${o.t !== 'peak' && o.st !== 1 ⟦js.peak⟧? ` <em>${o.st === 0 ? 'closed' : 'not listed'}</em>` : ''}</span><small>${t}</small></button>` + (o.t === 'piste' ? `<button class="star" data-f="${all.indexOf(o)}" aria-pressed="${isFav(o)}" aria-label="${esc(o.n)}: favourite"></button></div>` : o.t === 'lift' ? '</div>' : ''); let h = '';
  if (tab === 'Food') { $('list').innerHTML = eatHTML(ok); return; }
  if (tab === 'Pistes') { h += doneHTML() + `<div class="sort"><button data-s="steep" aria-pressed="${order === 'steep'}">By steepness</button><button data-s="colour" aria-pressed="${order === 'colour'}">By colour</button><button data-s="width" aria-pressed="${order === 'width'}">By width</button><button data-s="sun" aria-pressed="${order === 'sun'}">By sun</button>${LIVE ? `<button data-s="snow" aria-pressed="${order === 'snow'}">By snow, a guess</button>` : ''}</div>`;
    const line = o => row(o, COL[o.c], `<b style="color:${heat(o.max)}">${o.max}%</b><u><i style="width:${Math.min(100, o.max / .7)}%;background:${heat(o.max)}"></i></u>`), put = (t, s) => { if (s.length) h += `<h2>${t}</h2>` + s.map(line).join(''); }, S = pistes.filter(o => ok(o) && !away(o) && !gone(o)).sort((a, b) => b.max - a.max);
    h += `<p class="note">${order === 'sun' ? `Share of each piste in the sun ${off ? 'at ' + hhmm(AIR.ms) : 'now, ' + hhmm(AIR.ms)}. ${AIR.cloud === null ? 'Clouds are not counted here.' : AIR.cloud >= .85 ? '<b>Overcast at this time, so no direct sun.</b> The figures show where it would shine through a gap.' : AIR.cloud >= .35 ? '<b>Cloudy in part at this time,</b> so the sun comes and goes.' : 'Few clouds at this time.'} Shade is from mountains, not from trees. Move the slider under the map for another time.` : order === 'snow' ? `State of the snow ${off ? 'at ' + hhmm(AIR.ms) : 'now, ' + hhmm(AIR.ms)}, worked out from the weather of the last two days. <b>A guess, not a measurement.</b> Move the slider under the map for another time.` : order === 'width' ? 'Typical room between trees, roads and steep edges. The groomed strip can be narrower.' : 'The figure is the steepest 60 m of each piste.'}</p>`;
    if (order === 'width') { const wl = o => row(o, COL[o.c], `<b class="m">${o.w >= 100 ? '100 m+' : o.w < 30 ? '< 30 m' : o.w + ' m'}</b><u><i style="width:${Math.min(100, o.w)}%;background:#00a3af"></i></u>`), W = [...S].sort((a, b) => b.w - a.w || b.wp - a.wp), pw = (t, s) => { if (s.length) h += `<h2>${t}</h2>` + s.map(wl).join(''); }; pw('Extra wide', W.filter(o => o.wd)); pw('Medium, or wide in parts', W.filter(o => !o.wd && o.w >= 50)); pw('Narrow', W.filter(o => !o.wd && o.w < 50)); if (!S.length) h = none(); }
    else if (order === 'sun') { const D = seenAt(sunAt(AIR.ms)), Q = [...S].map(o => [o, sunShare(o, D)]).sort((a, b) => b[1] - a[1]), sl = ([o, v]) => row(o, COL[o.c], `<b class="m">${Math.round(v * 100)}%</b><u><i style="width:${v * 100}%;background:#f2a900"></i></u>`), ps = (t, s) => { if (s.length) h += `<h2>${t}</h2>` + s.map(sl).join(''); }; if (D.y <= 0) h += '<p class="note">The sun is below the horizon at this time.</p>'; else { ps(AIR.cloud >= .85 ? 'Out of the shade' : 'In the sun', Q.filter(q => q[1] >= .75)); ps(AIR.cloud >= .85 ? 'Partly in the shade' : 'Part sun, part shade', Q.filter(q => q[1] >= .25 && q[1] < .75)); ps('In the shade', Q.filter(q => q[1] < .25)); } if (!S.length) h = none(); }
    else if (order === 'snow') { const Q = S.map(o => [o, snowGuess(o)]).filter(q => q[1]); if (!Q.length) h += '<p class="note">No forecast is loaded for this time. It needs a signal.</p>'; for (const k in SNOWS) { const A = Q.filter(q => q[1].k === k).sort((a, b) => b[1].s - a[1].s); if (A.length) h += `<h2>${SNOWS[k][0]}</h2>` + A.map(([o, g]) => row(o, COL[o.c], g.low ? low1(SNOWS[g.low][0]) + ' lower down' : k === 'fresh' || k === 'some' ? 'about ' + Math.max(1, g.cm) + ' cm' : '')).join(''); } if (!S.length) h = none(); }
    else if (order === 'steep') { put('40% and over: can feel like a wall', S.filter(o => o.max >= 40)); put('30 to 39%: starts to feel steep', S.filter(o => o.max >= 30 && o.max < 40)); put('Under 30%: comfortable', S.filter(o => o.max < 30)); if (!S.length) h = none(); }
    else { for (const c in COL) put(NAMES[c], S.filter(o => o.c === c)); if (!S.length) h = none(); } }
  if (tab === 'Lifts') { const r = lifts.filter(isDone).length; h += `<div class="tally"><p><b>${r} of ${lifts.length}</b> lifts ridden, ${pct(r, lifts.length)}%</p><u><i style="width:${r / lifts.length * 100}%"></i></u></div>`; }
  if (tab === 'Lifts') h += '<p class="note">Purple discs mark where you board and purple arrows run uphill. Pylons are placed where OpenStreetMap has them, chairs have the right number of seats where it is known, and colours are illustrative. Tap a chairlift or gondola to see which summits you can spot from its top.</p>';
  if (tab === 'Lifts') { const s = NEXT.filter(q => ok(q.o || {n:q.name})); if (s.length) h += `<details class="next"${nextOpen ? ' open' : ''}><summary>Planned lifts <b>${s.length}</b></summary>` + s.map(q => `<div>${q.o ? `<button data-i="${all.indexOf(q.o)}">${esc(q.o.n)}</button>` : `<strong>${esc(q.name)}</strong>`}<em>${esc(q.when)}</em><p>${nextHTML(q)}</p></div>`).join('') + '<p class="note">Checked on ⟦checked⟧ December 2026. Plans change, so treat years as a guide.</p></details>'; }
  if (tab === 'Lifts') for (const k of ['Gondola', '⟦js.Gondola3⟧', 'Moving carpet']) { const s = lifts.filter(o => o.k === k && ok(o) && !away(o)).sort((a, b) => b.top - a.top); if (s.length) h += `<h2>${k}: bottom to top</h2>` + s.map(o => row(o, '#6a2bd0', `${o.bot.toLocaleString('en-GB')} to ${fm(o.top)}`)).join(''); }
  if (tab === 'Summits') for (const [t, f] of [['Around the pistes', 1], ['Beyond the ski area', 0]]) { const s = peaks.filter(o => o.s === f && ok(o)).sort((a, b) => b.e - a.e); if (s.length) h += `<h2>${t}</h2>` + s.map(o => row(o, '#14233a', fm(o.e))).join(''); }
  const nd = !calmLifts ? '' : tab === 'Pistes' ? `<p class="note">Left out: ${pistes.filter(needsDrag).length} pistes you can only reach by tire-fesses.</p>` : tab === 'Lifts' ? `<p class="note">Left out: ${lifts.filter(o => o.k === 'Drag lift').length} tire-fesses, and ⟦js.fesses⟧ you can only reach by one.</p>` : ''; $('list').innerHTML = (h || '<p>Nothing with that name here. Try another tab.</p>') + nd + (tab === 'Pistes' && nDone() ? '<button class="plainb" id="undone">Clear all ticks</button>' : tab === 'Lifts' && lifts.some(isDone) ? '<button class="plainb" id="unrode">Clear all ticks</button>' : ''); };
const tabs = () => { $('tabs').innerHTML = ['Plan', 'Pistes', 'Lifts', ...(eats.length + wcs.length ? ['Food'] : []), 'Weather', 'Summits', 'PDF map'].map(t => `<button role="tab" aria-selected="${t === tab}" data-t="${t}">${t === 'PDF map' ? 'PDF' : t}</button>`).join(''); };
$('tabs').onclick = e => { const t = e.target.dataset.t; if (!t) return; tab = t; tabs(); closePano(); if (t !== 'PDF map') closeSheet(); if (t === 'Plan') openPlan(...planAt); else { if (plan && !trip && !best) { stopSki(); setPlan(null); } rows(); if (t === 'PDF map') openSheet(); } toTabs(); }; $('q').oninput = rows;
$('list').onclick = e => { const eb = e.target.closest('[data-e]'); if (eb) { eatBy = eb.dataset.e; return rows(); } const sr = e.target.closest('[data-f]'); if (sr) { star(all[sr.dataset.f]); const again = $('list').querySelector(`[data-f="${sr.dataset.f}"]`); if (again) again.focus({preventScroll:true}); return; } const tk = e.target.closest('[data-d]'); if (tk) { const o = all[tk.dataset.d]; mark([o], !isDone(o)); const again = $('list').querySelector(`[data-d="${tk.dataset.d}"]`); if (again) again.focus({preventScroll:true}); return; }
  if (e.target.id === 'unrode') { if (e.target.dataset.sure) return mark(lifts, false); e.target.dataset.sure = 1; const r = lifts.filter(isDone).length; e.target.textContent = `Tap again to clear ${r} ${r === 1 ? 'tick' : 'ticks'}`; return; }
  if (e.target.id === 'undone') { if (e.target.dataset.sure) return mark(pistes, false); e.target.dataset.sure = 1; e.target.textContent = `Tap again to clear ${nDone()} ${nDone() === 1 ? 'tick' : 'ticks'}`; return; } if (e.target.id === 'didloop') { const S = loopPistes(plan.loop); mark(S, !S.every(isDone)); return; }
  const so = e.target.closest('[data-s]'); if (so) { order = so.dataset.s; if (order === 'width' && !roomy) setRoomy(true); return rows(); } const p = e.target.closest('[data-p]'), l = e.target.closest('[data-l]'); if (p) { openPlan(+p.dataset.p, -1); return toTabs(); } if (l) return openPlan(planAt[0], +l.dataset.l === planAt[1] ? -1 : +l.dataset.l); if (e.target.id === 'play') { playLoop(); stage.scrollIntoView({block:'nearest'}); return; }
  const r = e.target.closest('.row, details.next [data-i]'); if (r) pick(all[r.dataset.i], true); };
$('diff').innerHTML = '<button id="favc" aria-pressed="false"></button>' + Object.keys(COL).map(c => `<button data-c="${c}" aria-pressed="true" style="--c:${COL[c]}"><i></i>${NAMES[c]} ${pistes.filter(o => o.c === c).length}</button>`).join('');
$('diff').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'favc') return setFav(!favOnly); const c = b.dataset.c; on[c] = !on[c]; b.setAttribute('aria-pressed', on[c]); paint(); };
$('layers').innerHTML = Object.keys(show).map(k => `<button data-k="${k}" aria-pressed="true">${k[0].toUpperCase() + k.slice(1)}</button>`).join('');
$('layers').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; show[k] = !show[k]; b.setAttribute('aria-pressed', show[k]); G[k].visible = show[k]; if (k === 'snow') paintSnow(); if (k === 'food') saveJ('ski-eat', {off:show.food ? 0 : 1}); sig = ''; if (k === 'roads' || k === 'parking' || k === 'snow') paint(); };
tabs(); rows(); $('stop').onclick = () => { stopSki(); if (plan) viewLoop(); };

/* ---------- hide or show the side panel ---------- */
const wide = v => { $('app').classList.toggle('wide', v); $('side').setAttribute('aria-expanded', !v); $('sidet').textContent = v ? 'Show panel' : 'Hide panel'; sig = ''; try { localStorage.setItem('⟦id⟧-wide', v ? '1' : ''); } catch (e) {} };
$('side').onclick = () => wide(!$('app').classList.contains('wide'));
try { if (localStorage.getItem('⟦id⟧-wide')) wide(true); } catch (e) {}

/* ---------- favourite pistes ---------- */
const favText = () => { const n = pistes.filter(isFav).length; $('favc').textContent = `★ Favourites ${n}`; $('keyf').textContent = n ? `Showing your ${n === 1 ? 'favourite' : n + ' favourites'}, the rest is faded. ` : 'No favourites yet: tap the star beside a piste. '; L.forEach(l => { if (l.cls === 'piste') l.e.classList.toggle('fav', isFav(l.o)); }); };
const star = o => { if (isFav(o)) delete fav[o.n]; else fav[o.n] = 1; try { localStorage.setItem('⟦id⟧-fav', JSON.stringify(fav)); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => 0); } catch (e) {} favText(); paint(); rows(); sig = ''; if ($('favb') && sel) favBtn(sel); };
const setFav = v => { favOnly = v; $('favc').setAttribute('aria-pressed', v); $('keyf').hidden = !v; keyOn(); favText(); paint(); rows(); sig = ''; };

/* ---------- pistes already skied ---------- */
const leftText = () => { pctText(); const left = pistes.filter(o => !isDone(o)), open = left.filter(o => o.st === 1).length; $('keyl').textContent = left.length ? `Faded: ${nDone()} skied. ${left.length} left to do${left.some(o => o.nt) ? '. Open slopes are announced in the morning' : `, ${open} of them open in this bulletin`}. ` : `All ${pistes.length} pistes skied. Bravo! `; L.forEach(l => { if (l.cls === 'piste' || l.cls === 'lift') l.e.classList.toggle('did', isDone(l.o)); }); };
const mark = (S, v) => { const d = new Date(), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; for (const o of S) { const T = o.t === 'lift' ? rode : done; if (!v) delete T[o.n]; else if (!isDone(o)) T[o.n] = iso; } try { localStorage.setItem('⟦id⟧-done', JSON.stringify(done)); localStorage.setItem('⟦id⟧-rode', JSON.stringify(rode)); if (v && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => 0); } catch (e) {}
  leftText(); paint(); rows(); sig = ''; if ($('did') && sel) didBtn(sel); };
const setLeft = v => { leftOnly = v; $('left').setAttribute('aria-pressed', v); $('keyl').hidden = !v; keyOn(); leftText(); paint(); rows(); sig = ''; try { localStorage.setItem('⟦id⟧-left', v ? '1' : ''); } catch (e) {} };
$('left').onclick = () => setLeft(!leftOnly);

/* ---------- no drag lifts (tire-fesses) ---------- */
/* the box at the bottom of the map. Closed with its cross, for all resorts, until the i is tapped; a past day being shown opens it, as it holds the way back */
let keyShut = false; try { keyShut = localStorage.getItem('ski-key') === '0'; } catch (e) {}
const keyOn = () => { const any = status || roomy || calmLifts || leftOnly || favOnly || dayOnly; $('key').hidden = !any || keyShut && !dayOnly; $('keyi').hidden = !any || !$('key').hidden; $('keyx').hidden = !!dayOnly; sig = ''; };
const shutKey = v => { keyShut = v; try { localStorage.setItem('ski-key', v ? '0' : '1'); } catch (e) {} keyOn(); }; $('keyx').onclick = () => { shutKey(true); $('keyi').focus({preventScroll:true}); }; $('keyi').onclick = () => { shutKey(false); $('keyx').focus({preventScroll:true}); };
const setCalm = v => { calmLifts = v; $('nodrag').setAttribute('aria-pressed', v); $('keyd').hidden = !v; keyOn(); dragParts.forEach(m => { m.visible = !v; }); plans = by('plan').filter(p => !!p.nd === v); try { localStorage.setItem('⟦id⟧-nodrag', v ? '1' : ''); } catch (e) {}
  if (sel && away(sel)) pick(null); if (trip) { planAt = [planAt[0], -1]; showWay(trip.from, trip.target); } else if (best) { planAt = [planAt[0], -1]; showBest(best.from.home ? null : best.from); } else if (plan) openPlan(planAt[0], -1); else { planAt = [planAt[0], -1]; paint(); rows(); if (sel && !ski) pick(sel, false); } sig = ''; };
$('nodrag').onclick = () => { stopSki(); setCalm(!calmLifts); };
$('keyd').textContent = `Tire-fesses hidden. Faded: ${pistes.filter(needsDrag).length} pistes that need one. `;

favText(); leftText(); try { if (localStorage.getItem('⟦id⟧-left')) setLeft(true); } catch (e) {}

/* ---------- open and closed ---------- */
const setStatus = v => { status = v; $('open').setAttribute('aria-pressed', v); keyOn(); $('keyt').hidden = !v; shutCable.color.set(v ? 0x8b95a3 : 0x6a2bd0); L.forEach(l => { if (l.cls === 'piste' || l.cls === 'lift') l.e.classList.toggle('shut', shut(l.o)); }); paint(); sig = ''; };
$('open').onclick = () => setStatus(!status);
const keyText = () => { const n = a => `${a.filter(o => o.st === 1).length} of ${a.length}`; const m = new Date(); m.setHours(9, 20, 0, 0); const late = !bul.old && Date.now() > +m && new Date(bul.at) < m.setHours(9, 0, 0, 0); $('keyi').classList.toggle('old', !!(bul.old || late)); $('keyt').textContent = (bul.old ? 'Out of date. ' : late ? `This is an older bulletin, not today’s. ${LIVE ? 'Press Refresh. ' : ''}` : '') + `Coloured: open or due to open, ${bul.day}. Grey: closed or not ⟦js.closed⟧${n(pistes)} mapped pistes${lifts.some(o => o.nu) ? '. The bulletin has no lift status' : ` and ${n(lifts)} lifts`}. ⟦js.lifts⟧Bulletin of ${bul.when}. `; };
keyText();
setStatus(status);
try { if (localStorage.getItem('⟦id⟧-nodrag')) setCalm(true); } catch (e) {}

/* The resort's bulletin page cannot be read by another website directly, so a public page reader (r.jina.ai) fetches it on request.
   If that fails, the copy that GitHub saves is used instead. */
const BULLETINS = ⟦bulletins⟧;
const ENT = {amp:'&', lt:'<', gt:'>', quot:'"', apos:"'", nbsp:' ', agrave:'à', acirc:'â', eacute:'é', egrave:'è', ecirc:'ê', ccedil:'ç', ocirc:'ô', icirc:'î', iuml:'ï', Egrave:'È', Eacute:'É'};
const unent = t => t.replace(/&#x([\da-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d)).replace(/&(\w+);/g, (m, n) => ENT[n] || m);
const pageText = h => [...h.replace(/<!--[\s\S]*?-->|<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ').matchAll(/<img\b[^>]*?\ssrc\s*=\s*["']?([^"'\s>]+)[^>]*>|<[^>]+>|([^<]+)/gi)].map(m => m[1] ? '<' + m[1].split(/[?#]/)[0].split('/').pop().replace(/\.(svg|png|jpe?g|webp)$/i, '') + '>' : m[2] ? unent(m[2]).replace(/\s+/g, ' ').trim() : '').filter(Boolean).join(' ');
const FR_M = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'], two = v => String(v).padStart(2, '0');
/* Auron: piste by piste, sent by the resort to skipass.com each morning. Lifts are not in it. */
/* Auron's own bulletin is a one-page document on Calaméo, posted the afternoon before. Its table is real text, except for a few ticks that sit in the page's background picture: a row with no mark in the text is looked up there. */
const readCalameo = async (key, book, out) => {
  const raw = (await (await fetch('https://r.jina.ai/https://d.calameo.com/viewer/book/get?bkcode=' + book, {headers:{'x-respond-with':'html', 'x-no-cache':'true'}, signal:limit(25000)})).text()).replace(/\\\//g, '/'), g = r => (raw.match(r) || [])[1], K = g(/"key":"([\w-]+)"/), ex = g(/"expires":(\d+)/), pa = g(/"path":"([^"]+)"/), si = g(/"signature":"(\w+)"/); if (!K) throw Error('no document');
  const q = await fetch(`https://ps.calameoassets.com/${K}/p1.svgz` + (si ? `?_token_=exp=${ex}~acl=${pa}~hmac=${si}` : ''), {signal:limit(25000)}); if (!q.ok) throw Error(q.status); const d = new DOMParser().parseFromString(await q.text(), 'image/svg+xml'), T = [...d.querySelectorAll('text')].map(t => { const m = (t.getAttribute('transform') || '').match(/-?[\d.]+/g); return m && m.length > 5 ? {x:+m[4], y:+m[5], t:t.textContent.trim()} : null; }).filter(Boolean), W = +(d.documentElement.getAttribute('viewBox') || '0 0 1131').split(/\s+/)[2];
  const day = T.map(t => t.t.replace(/\s/g, '').match(/^(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)(\d{1,2})(?:er)?([a-zéûô]+)(\d{4})$/i)).find(Boolean), mo = day ? FR_M.indexOf(day[2].toLowerCase()) : -1; if (mo < 0) throw Error('no date');
  const im = d.querySelector('image'), src = im && (im.getAttribute('xlink:href') || im.getAttribute('href')), c = document.createElement('canvas'), cx = c.getContext('2d', {willReadFrequently:true}); let f = 0; if (src) { const b = await createImageBitmap(await (await fetch(src)).blob()); c.width = b.width; c.height = b.height; cx.drawImage(b, 0, 0); f = b.width / W; }
  const ink = (x, y) => { if (!f) return 0; const p = cx.getImageData(Math.round(x * f), Math.round((y - 13) * f), Math.round(38 * f), Math.round(17 * f)).data; let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]) > 40 || p[i] + p[i + 1] + p[i + 2] < 450) n++; return n / (p.length / 4); };
  const O = T.filter(t => t.t === 'Ouverte').sort((a, b) => a.x - b.x), F = T.filter(t => /^Ferm/.test(t.t)).sort((a, b) => a.x - b.x); if (O.length < 2 || F.length < 2) throw Error('the table has moved'); const cols = [[O[0].x, F[0].x], [O[O.length - 1].x, F[F.length - 1].x]];
  const mark = (y, [o, z]) => { const m = T.find(t => Math.abs(t.y - y) < 7 && t.x > o - 8 && t.x < z + 45 && /^[x✓✔]$/i.test(t.t)); if (m) return m.x < z - 6 && !/x/i.test(m.t) ? 'scheduled' : /x/i.test(m.t) ? 'closed' : ''; const a = ink(o + 5, y), b = ink(z + 4, y); return a > .05 && a > b * 2 ? 'scheduled' : b > .05 && b > a * 2 ? 'closed' : ''; };
  const near = (t, a, b) => T.filter(q => q !== t && Math.abs(q.y - t.y) < 5 && q.x > a && q.x < b).sort((p, r) => p.x - r.x), two2 = v => v.replace(/h/i, ':').padStart(5, '0'); let n = 0, l = 0;
  for (const t of T) {
    if (/^[VBRN]$/.test(t.t) && t.x < cols[0][0]) { const m = near(t, t.x + 5, cols[0][0] - 10).map(q => q.t).join(''), s = m && mark(t.y, cols[0]); if (s) { out.piste[key + {V:'verte', B:'bleue', R:'rouge', N:'noire'}[t.t] + ':' + m] = {s}; n++; } }
    if (/^(TPH|TC|TS|TSD|TK|Tcorde|Télécorde)$/i.test(t.t) && t.x > cols[0][1] && t.x < cols[1][0]) { const r = near(t, t.x + 5, cols[1][0] - 10).map(q => q.t), all = r.join(' '), h = all.match(/(\d{1,2}h\d\d)\s*-\s*(\d{1,2}h\d\d)/i), m = all.replace(/\d{1,2}h\d\d.*$/i, '').trim(), s = m && mark(t.y, cols[1]); if (s) { out.lift[key + m] = {s, ...(h ? {a:two2(h[1]), z:two2(h[2])} : {})}; l++; } } }
  if (n < 30 || l < 12) throw Error('unexpected bulletin'); return `${day[3]}-${two(mo + 1)}-${two(day[1])}T09:00`; };
const parseSkipass = (html, key, out) => { let n = 0; for (const m of html.matchAll(/slope-color-circle[^"]*?(verte|bleue|rouge|noire)[^"]*"[^>]*>\s*<\/span>\s*([^<]+?)\s*<span[^>]*class="(\w+)/g)) { out.piste[key + m[1] + ':' + unent(m[2]).replace(/\s+/g, ' ')] = {s:/^ouv/.test(m[3]) ? 'opened' : 'closed'}; n++; }
  const t = pageText(html), d = t.match(/mise à jour le (\d{1,2}) (\S+) (\d{4}) à (\d\d):(\d\d)/) || t.match(/Bulletin du (\d{1,2}) (\S+) (\d{4})/), mo = d ? FR_M.indexOf(d[2].toLowerCase()) : -1; if (mo < 0 || n < 25) throw Error('unexpected bulletin'); out.nolifts = 1; return `${d[3]}-${two(mo + 1)}-${two(d[1])}T${d[4] || '09'}:${d[5] || '00'}`; };
/* Flachau: the resort's own page of open lifts and pistes, one panel per village. It gives the day only, so the time is when it was read. */
const parseSnowSpace = (html, key, out) => { const doc = new DOMParser().parseFromString(html, 'text/html'), A = {3:'F', 4:'W', 5:'J', 1036:'K'}; let n = 0, l = 0;
  for (const id in A) { const p = doc.getElementById('tab-pane-' + id); if (p) for (const t of p.querySelectorAll('.lift-table')) { const what = t.previousElementSibling ? t.previousElementSibling.textContent.trim() : ''; if (!/^(Lifts|Pistes)/.test(what)) continue; for (const w of t.querySelectorAll('.lift-table__body .lift-table-row')) { const st = w.querySelector('.lift-status'), nm = w.children[1] ? w.children[1].textContent.replace(/\s+/g, ' ').trim() : '', c = w.querySelector('[class*=slope-type--]'), col = c ? (c.className.match(/slope-type--(\w+)/) || [])[1] : ''; if (!st || !nm) continue; const lift = /^Lifts/.test(what); if (!lift && !/^(blue|red|black)$/.test(col)) continue; const k = lift ? `${A[id]}:${nm}` : `${A[id]}:${col}:${nm}`, o = {s:/--open/.test(st.className) ? 'opened' : 'closed'}, L4 = out[lift ? 'lift' : 'piste']; if (L4[k] && L4[k].s === 'opened') continue; L4[k] = o; lift ? l++ : n++; } } }
  const t = doc.body.textContent.replace(/\s+/g, ' '), d = t.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})[^\d]{0,12}Mountain: (\d+) cm Valley: (\d+) cm/); if (!d || n < 35 || l < 30) throw Error('unexpected bulletin'); const day = `${d[3]}-${two(d[2])}-${two(d[1])}`; out.depth = {n:[+d[5], Math.round((+d[4] + +d[5]) / 2), +d[4]], day};
  const now = new Date(), pt = now.toLocaleTimeString('en-GB', {timeZone:'Europe/Vienna', hour:'2-digit', minute:'2-digit'}), today = now.toLocaleDateString('en-CA', {timeZone:'Europe/Vienna'}); return `${day}T${day === today && pt < '16:59' ? pt : '16:59'}`; };
/* La Colmiane: the resort only posts a picture each day. Its table never moves, so the ticks are read from the picture; the coloured letters beside each row prove that the table is where it should be. */
const readPicture = async (key, url, out) => { const q = await fetch('https://r.jina.ai/' + url, {headers:{'x-respond-with':'html', 'x-no-cache':'true'}, signal:limit(20000)}); if (!q.ok) throw Error(q.status); const src = [...(await q.text()).matchAll(/src="([^"]*bulletin_neige\/[^"]*?(\d\d)-(\d\d)-(\d{4})[^"]*\.(?:png|jpe?g))"/gi)][0]; if (!src) throw Error('no picture'); const im = new URL(src[1], url).href; out.picture = im;
  const p = await fetch('https://images.weserv.nl/?w=1191&url=' + encodeURIComponent(im), {signal:limit(25000)}); if (!p.ok) throw Error(p.status); const b = await createImageBitmap(await p.blob()), c = document.createElement('canvas'); c.width = 1191; c.height = 1684; const x2 = c.getContext('2d', {willReadFrequently:true}); x2.drawImage(b, 0, 0, 1191, 1684);
  const ink = (x, y, w, hh, f) => { const d = x2.getImageData(Math.round(x), Math.round(y), Math.round(w), Math.round(hh)).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (f(d[i], d[i + 1], d[i + 2])) n++; return n / (d.length / 4); }, BADGE = {V:(r, g, b2) => g > 170 && r < 150 && b2 < 170, B:(r, g, b2) => b2 > 170 && r < 90 && g < 90, R:(r, g, b2) => r > 190 && g < 90 && b2 < 90, N:(r, g, b2) => r < 60 && g < 60 && b2 < 60}, dark = (r, g, b2) => Math.min(r, g, b2) < 165;
  for (const [nm, k, y] of PICTURE.pistes) { if (ink(PICTURE.badge, y - 9, 40, 18, BADGE[k]) < .4) throw Error('the table has moved'); out.piste[key + nm] = {s:ink(PICTURE.cell, y - 13, PICTURE.wide, 26, dark) > PICTURE.min ? 'opened' : 'closed'}; } for (const [nm, y] of PICTURE.lifts) out.lift[key + nm] = {s:ink(PICTURE.cell, y - 11, PICTURE.wide, 22, dark) > PICTURE.min ? 'opened' : 'closed'};
  return `${src[4]}-${src[3]}-${src[2]}T09:00`; };
const PICTURE = {badge:601, cell:1010, wide:122, min:.012, pistes:[], lifts:[]}; { const Y = v => (v - 26) * 1.985; 'L\'Edelweiss|V|210;La Banane|V|230;Accès direct télésiège|V|251;Les Dahuts|V|271;La Kiwi|V|292;Le Suc|B|319;L\'Orange|B|340;Les Avocats|B|360;La Mandarine|B|380;La Citron|B|400;Les Crêtes|R|429;Le Stade de slalom|R|450;Les Câbles|R|470;Les Myrtilles|R|490;La Balma|R|510;Les Airelles|R|530;Les Bachas|N|557;La Diable|N|577'.split(';').forEach(v => { const [n, k, y] = v.split('|'); PICTURE.pistes.push([n, k, Y(+y)]); }); 'Tapis roulant ESF|743;Téléski Jardin d’enfants ESF|759;Téléski du Col|775;Téléski de la Banane|790.5;Téléski du Pic|806;Téléski du Conquet|822;Télésiège du Pic|838'.split(';').forEach(v => { const [n, y] = v.split('|'); PICTURE.lifts.push([n, Y(+y)]); }); }
const parseBulletin = (html, key, out) => { const t = pageText(html), d = t.match(/(\d\d)\/(\d\d)\/(\d{4}) à (\d\d):(\d\d)/), n = {lift:0, piste:0};
  for (const m of t.matchAll(/<([A-Z0-9_]+)> ([^<]+?)(?: (\d\d:\d\d) - (\d\d:\d\d)(?: ([^<]*?))?)? <([A-Za-z_]+)> <lp_runway_trail_(\w+)>/g)) { const kind = /^DOWNHILL/.test(m[1]) ? 'piste' : /PARK|BOARDER/.test(m[1]) ? null : /LIFT|GONDOLA|CARPET|FUNI|TRAM|CABLE|ROPE/.test(m[1]) || /^(FUNI|TPH|TP|TC|TSD|TS|TK|TAPIS) ?/i.test(m[2]) ? 'lift' : null; if (!kind) continue;
    const o = {s:m[7]}; if (m[3]) { o.a = m[3]; o.z = m[4]; } if (m[5]) o.m = m[5].slice(0, 160); if (/groomed/i.test(m[6])) o.g = /^not/i.test(m[6]) ? 0 : 1; out[kind][key + m[2].trim()] = o; n[kind]++; }
  if (!d || n.piste < 30 || n.lift < 12) throw Error('unexpected bulletin'); return `${d[3]}-${d[2]}-${d[1]}T${d[4]}:${d[5]}`; };
const limit = ms => AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;
const readLive = async () => { const items = {lift:{}, piste:{}}, at = await Promise.all(BULLETINS.map(async ([key, url, kind]) => { if (kind === 'picture') return readPicture(key, url, items); if (kind === 'calameo') { const [book, spare] = url.split(' '); try { return await readCalameo(key, book, items); } catch (e) { items.lift = {}; items.piste = {}; url = spare; kind = 'skipass'; } } const q = await fetch('https://r.jina.ai/' + url, {headers:{'x-respond-with':'html', 'x-no-cache':'true'}, signal:limit(30000)}); if (!q.ok) throw Error(q.status); return (kind === 'skipass' ? parseSkipass : kind === 'snowspace' ? parseSnowSpace : parseBulletin)(await q.text(), key, items); })); const {nolifts, depth, picture, ...its} = items; return {at:at.sort()[0], items:its, ...(nolifts ? {nolifts} : {}), ...(depth ? {depth} : {}), ...(picture ? {picture} : {}), read:new Date().toISOString()}; };
/* snow depths by altitude and side, and the avalanche risk, both from the Météo-France bulletin of about 16:00 for the next day */
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const readDepths = async () => { if (WEATHER.at) throw Error('comes with the bulletin'); const q = await fetch('https://r.jina.ai/' + WEATHER.depths, {headers:{'x-respond-with':'markdown'}, signal:limit(20000)}); if (!q.ok) throw Error(q.status); const t = await q.text(), i = t.indexOf('massif : ' + WEATHER.massif); if (i < 0) throw Error('no massif'); const p = t.slice(i, i + 900), n = [], s = []; for (const z of [1500, 2000, 2500]) { const m = p.match(new RegExp(`\\|\\s*${z} m\\s*\\|\\s*(\\d+) cm\\s*\\|\\s*(\\d+) cm`)); if (!m) throw Error('no depths'); n.push(+m[1]); s.push(+m[2]); }
  const d = p.match(/Validité\s*:\s*(\d+)(?:er)?\s+(\S+)\s+(\d{4})/), mo = d ? MONTHS.indexOf(d[2].toLowerCase()) : -1; if (mo < 0) throw Error('no date'); return {n, s, until:`${d[3]}-${String(mo + 1).padStart(2, '0')}-${d[1].padStart(2, '0')}T18:00:00+01:00`}; };
const readRisk = async () => { const day = o => { const d = new Date(Date.now() + o * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  for (const d of new Date().getHours() >= 16 ? [day(1), day(0)] : [day(0)]) { const q = await fetch(`https://static.avalanche.report/eaws_bulletins/${d}/${d}-${WEATHER.eaws || 'FR'}.json`, {signal:limit(15000)}); if (!q.ok) continue; const b = ((await q.json()).bulletins || []).find(b => (b.regions || []).some(x => x.regionID === WEATHER.region)); if (!b || !b.validTime || !(Date.parse(b.validTime.endTime) > Date.now())) continue;
    const L5 = {low:1, moderate:2, considerable:3, high:4, very_high:5}, num = v => v === undefined ? 0 : Number.isFinite(+v) ? +v : 0, risk = (b.dangerRatings || []).filter(v => L5[v.mainValue]).map(v => ({v:L5[v.mainValue], from:num((v.elevation || {}).lowerBound), to:num((v.elevation || {}).upperBound)})).sort((a, b) => b.v - a.v); const c = String((b.snowpackStructure || {}).comment || ''), m = c.match(/Limites?[^\n:]{0,40}ski[^\n:]{0,20}:\s*([^\n]+?\.)(?:\s|$)/i);
    if (!risk.length) continue; return {risk, riskUntil:b.validTime.endTime, limits:m ? m[1].slice(0, 260) : ''}; } throw Error('no risk'); };
let snowAsked = 0; const refreshSnow = async () => { if (!LIVE || Date.now() - snowAsked < 18e5 || snow.read && Date.now() - snow.read < 3 * 36e5) return; snowAsked = Date.now(); const [a, b] = await Promise.allSettled([readDepths(), readRisk()]); if (a.status !== 'fulfilled' && b.status !== 'fulfilled') return; const j = {...snow, ...(a.value || {}), ...(b.value || {})}; if ((a.value || WEATHER.at) && b.value) j.read = Date.now(); if (!goodSnow(j)) return;
  const moved = j.n.join() + j.s.join() !== snow.n.join() + snow.s.join(); snow = j; try { localStorage.setItem('⟦id⟧-snow', JSON.stringify(j)); } catch (e) {} if (moved) { paintSnow(); paint(); } if (tab === 'Weather') rows(); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshSnow(); }); addEventListener('online', refreshSnow);
const readSaved = async () => { if (!/^http/.test(LIVE)) throw Error('no saved copy'); const q = await fetch(LIVE + '?t=' + Math.floor(Date.now() / 6e4), {cache:'no-store', signal:limit(12000)}); if (!q.ok) throw Error(q.status); return q.json(); };

/* when the map opens, when you come back to it, and with the Refresh button */
let asked = 0, asking = false;
const refresh = async hand => {
  if (!LIVE || asking || !hand && Date.now() - asked < 12e5) return; asking = true; asked = Date.now(); const b = $('fresh'); b.disabled = true; b.textContent = 'Checking…'; let say = 'Refresh', j = null, live = true;
  try { j = await readLive(); if (!goodStatus(j)) throw 0; } catch (e) { live = false; j = await readSaved().catch(() => null); }
  if (goodStatus(j)) { if (j.at >= bul.at) { const newer = j.at > bul.at, wasOld = bul.old; useStatus(j); if (j.depth && live) { const w = {...snow, n:j.depth.n, s:j.depth.n, until:j.depth.day + 'T18:00:00+01:00'}; if (goodSnow(w)) { const ch = w.n.join() !== snow.n.join(); snow = w; try { localStorage.setItem('⟦id⟧-snow', JSON.stringify(w)); } catch (e) {} if (ch) { paintSnow(); paint(); } } } try { localStorage.setItem('⟦id⟧-status', JSON.stringify(j)); } catch (e) {} keyText(); leftText(); setStatus(status || wasOld && !bul.old); rows(); if (sel && !ski) pick(sel, false); if (hand) say = newer ? 'Updated' : live ? 'Already up to date' : 'Live bulletin not reachable'; } else if (hand) say = live ? 'Already up to date' : 'Live bulletin not reachable'; }
  else { if (hand) say = navigator.onLine === false ? 'No connection' : 'Live bulletin not reachable'; else asked = 0; }
  asking = false; b.disabled = false; b.textContent = say; if (say !== 'Refresh') setTimeout(() => { if (!asking) b.textContent = 'Refresh'; }, 3000); };
$('fresh').hidden = !LIVE; $('fresh').onclick = () => refresh(true);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { refresh(); setAir(); refreshWx(); } }); addEventListener('online', () => { refresh(); refreshWx(); });

/* ---------- extra wide slopes ---------- */
const roomText = o => o.w >= 100 ? '100 m or more' : o.w < 30 ? 'under 30 m' : 'about ' + o.w + ' m';
const setRoomy = v => { roomy = v; $('wide').setAttribute('aria-pressed', v); $('keyw').hidden = !v; keyOn(); L.forEach(l => { if (l.cls === 'piste') l.e.classList.toggle('roomy', v && !!l.o.wd); }); paint(); sig = ''; };
$('wide').onclick = () => setRoomy(!roomy);
$('keyw').textContent = `Turquoise: at least 60 m of room to turn, strongest on the wide slopes. ${pistes.filter(o => o.wd).length} slopes are extra wide. `;

/* ---------- pointing at the ground ---------- */
const ray = new THREE.Raycaster(), hit = (cx, cy) => { const r = cv.getBoundingClientRect(); ray.setFromCamera({x:(cx - r.left) / r.width * 2 - 1, y:1 - (cy - r.top) / r.height * 2}, cam); const o = ray.ray.origin, d = ray.ray.direction; let t = 0, s = 12; for (let i = 0; i < ⟦js.i⟧; i++, t += s) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; s = 12 + t * .003; if (Math.abs(x) > WX / 2 || Math.abs(z) > WY / 2) { if (t > ⟦js.Math⟧; continue; } if (y <= groundY(x, z)) { let a = t - s, b = t; for (let k = 0; k < 12; k++) { const m = (a + b) / 2; o.y + d.y * m <= groundY(o.x + d.x * m, o.z + d.z * m) ? b = m : a = m; } return {x:o.x + d.x * b + WX / 2, y:WY / 2 - o.z - d.z * b, d:b}; } } return null; };
let down = null, mv = null, anchor = null, lastD = 0, wheelT = 0; const fingers = new Map();
// labels let every gesture through to the map, so a tap or hover on one is worked out here
const labelAt = (cx, cy) => { const b = cv.getBoundingClientRect(), x = cx - b.left, y = cy - b.top; return L.filter(l => l.s && (l.o || l.ref || l.go) && l.r && x > l.r[0] && x < l.r[2] && y > l.r[1] && y < l.r[3]).sort((a, b) => b.k - a.k)[0]; };
// zoom towards the fingers or the mouse, not only the middle of the screen
const zoomTo = () => { const d = cam.position.distanceTo(ctl.target), on = anchor && !fly && !ski && !gaze && (fingers.size > 1 || performance.now() - wheelT < 250); if (on && lastD) { const k = d / lastD; if (Math.abs(k - 1) > 1e-4 && k > .3 && k < 3) { const dx = (anchor[0] - ctl.target.x) * (1 - k), dz = (anchor[1] - ctl.target.z) * (1 - k); ctl.target.x += dx; ctl.target.z += dz; cam.position.x += dx; cam.position.z += dz; } } lastD = d; };
// two fingers turning, or a sideways two-finger swipe on a trackpad, rotate the map
let turn = null;
const spin = a => { const px = anchor ? anchor[0] : ctl.target.x, pz = anchor ? anchor[1] : ctl.target.z, c = Math.cos(a), s = Math.sin(a); for (const v of [cam.position, ctl.target]) { const x = v.x - px, z = v.z - pz; v.x = px + x * c + z * s; v.z = pz - x * s + z * c; } };
const twist = () => { if (fingers.size !== 2 || ski || gaze) return; const [a, b] = [...fingers.values()], g = Math.atan2(b[1] - a[1], b[0] - a[0]); if (!turn) { turn = {g, sum:0, on:false}; return; } let d = g - turn.g; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; turn.g = g; turn.sum += d; if (!turn.on && Math.abs(turn.sum) > .09) turn.on = true; else if (turn.on) spin(d); };
stage.addEventListener('wheel', e => { if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.2) { e.preventDefault(); e.stopPropagation(); if (e.target === cv && !ski) { fly = null; anchor = null; spin(-e.deltaX * .003); } } }, {passive:false, capture:true});
const setAnchor = (x, y) => { const h = hit(x, y); anchor = h ? [X(h.x), Z(h.y)] : null; };
const lift = e => { fingers.delete(e.pointerId); if (fingers.size < 2) anchor = null; }; addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
for (const t of ['gesturestart', 'gesturechange']) stage.addEventListener(t, e => e.preventDefault());   // stop Safari zooming the page
stage.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, {passive:false});
cv.addEventListener('pointerdown', e => { if (e.isPrimary) fingers.clear(); fingers.set(e.pointerId, [e.clientX, e.clientY]); turn = null; down = fingers.size > 1 ? null : [e.clientX, e.clientY, labelAt(e.clientX, e.clientY), hit(e.clientX, e.clientY)]; if (fingers.size === 2) { const [a, b] = [...fingers.values()]; setAnchor((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } fly = null; if (ski) stopSki(); });
cv.addEventListener('wheel', e => { if (gaze) return zoomGaze(Math.exp(clamp(e.deltaY, -120, 120) * .0016)); fly = null; const n = performance.now(); if (n - wheelT > 250) setAnchor(e.clientX, e.clientY); wheelT = n; }, {passive:true, capture:true});
cv.addEventListener('pointerup', e => { if (gaze || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > (e.pointerType === 'mouse' ? 6 : 16)) return; const lb = moving || aim && aim === sel ? null : down[2]; if (lb) { down = null; if (lb.go) { if (lb.go.best) return pick(lb.go.best, false); openPlan(planAt[0], plans[planAt[0]].parts.indexOf(lb.go)); return toTabs(); } return pick(lb.o || lb.ref, !plan); } const h = down[3]; down = null; if (!h) return; if (!moving && !spot.off && spot.s && spot.r) { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (x > spot.r[0] && x < spot.r[2] && y > spot.r[1] && y < spot.r[3]) return setSpot(null); }
  if (moving) { placeHome(h.x, h.y); return pick(home, false); } if (aim && aim === sel) { const t = aim.target, f = {x:h.x, y:h.y}; aim = null; return t === 'best' ? showBest(f) : showWay(f, t); }
  let best = null, bd = Math.max(20, h.d * (e.pointerType === 'mouse' ? .012 : .022));
  for (const o of [...pistes.filter(o => on[o.c]), ...(show.lifts ? lifts.filter(o => !away(o)) : [])]) for (const p of o.segs || [o.p]) for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], ay = p[i - 1], bx = p[i] - ax, by2 = p[i + 1] - ay, t = clamp(((h.x - ax) * bx + (h.y - ay) * by2) / (bx * bx + by2 * by2 || 1), 0, 1), d = Math.hypot(h.x - ax - t * bx, h.y - ay - t * by2) + (o.t === 'lift' ? 8 : 0); if (d < bd) { bd = d; best = o; } } if (!best && show.parking) best = lots.find(o => o.p.length > 5 && inside(h.x, h.y, pairs(o.p))) || null; pick(best || trip || bestList(), false); setSpot(h); if (best && $('card').firstElementChild) $('card').firstElementChild.insertAdjacentHTML('afterend', `<p class="here">Where you tapped: <b>${fm(alt(h.x, h.y))}</b>, ${steepAt(h.x, h.y)}° slope. ${snowText(h.x, h.y)}.</p>`); });
cv.addEventListener('pointermove', e => { if (gaze) { const o = fingers.get(e.pointerId); if (!o) return; if (fingers.size === 1) turnGaze(e.clientX - o[0], e.clientY - o[1]); const gp = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }, g0 = fingers.size === 2 ? gp() : 0; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (g0) zoomGaze(g0 / Math.max(20, gp())); return; } if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, [e.clientX, e.clientY]); twist(); } if (e.pointerType === 'mouse' && !e.buttons) { mv = [e.clientX, e.clientY]; cv.style.cursor = labelAt(...mv) ? 'pointer' : 'grab'; } }); cv.addEventListener('pointerleave', () => { mv = null; if (!ski) $('read').hidden = true; });
const readout = () => { if (!mv || ski || gaze) return; const h = hit(...mv); mv = null; $('read').hidden = !h; if (h) { const s = steepAt(h.x, h.y); $('read').textContent = `${fm(alt(h.x, h.y))}, ${Math.round(s)}° slope`; } };

/* ---------- live GPS: only offered where the browser lets the page ask for a location ---------- */
const policy = document.permissionsPolicy || document.featurePolicy;
const gpsOk = 'geolocation' in navigator && isSecureContext && (policy && policy.allowsFeature ? policy.allowsFeature('geolocation') : !window.claude && !/claude/.test(location.hostname));
const me = {on:false, id:0, fix:null, follow:false, lock:null, dot:null, ring:null, L:null};
const meText = (t, c) => { $('me').hidden = !t; $('met').textContent = t || ''; $('me').style.setProperty('--c', c || '#0a84ff'); };
const nearest = (x, y, max) => { let b = null, d = max; for (const o of [...pistes, ...lifts]) for (const p of o.segs || [o.p]) for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], ay = p[i - 1], bx = p[i] - ax, by2 = p[i + 1] - ay, t = clamp(((x - ax) * bx + (y - ay) * by2) / (bx * bx + by2 * by2 || 1), 0, 1), q = Math.hypot(x - ax - t * bx, y - ay - t * by2) + (o.t === 'lift' ? 6 : 0); if (q < d) { d = q; b = o; } } return b; };
const meInit = () => { if (me.dot) return; const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'); k.fillStyle = '#0a84ff44'; k.beginPath(); k.arc(32, 32, 31, 0, 7); k.fill(); k.fillStyle = '#fff'; k.beginPath(); k.arc(32, 32, 19, 0, 7); k.fill(); k.fillStyle = '#0a84ff'; k.beginPath(); k.arc(32, 32, 14, 0, 7); k.fill();
  me.dot = new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c), sizeAttenuation:false, depthTest:false, transparent:true})); me.dot.scale.set(.034, .034, 1); me.dot.renderOrder = 9; scene.add(me.dot);
  me.ring = new THREE.LineLoop(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 3), 3)), new THREE.LineBasicMaterial({color:0x0a84ff})); me.ring.frustumCulled = false; world.add(me.ring);
  label('me', 'You', 0, 0, 6, 1200, null); me.L = L[L.length - 1]; me.L.free = true; };
const meFix = p => { if (!me.on) return; const c = p.coords, now = Date.now(); if (me.ts && (p.timestamp < me.ts || c.accuracy > me.acc * 3 && now - me.seen < 15000)) return; me.ts = p.timestamp; me.acc = c.accuracy; me.seen = now;
  const x = (c.longitude - ⟦js.longitude⟧, out = x < 0 || y < 0 || x > WX || y > WY, first = !me.fix;
  if (out) { me.fix = null; if (me.dot) me.dot.visible = me.ring.visible = false; if (me.L) me.L.off = true; const d = Math.hypot(x - ⟦js.hypot⟧) / 1000; return meText(`GPS works, but you are ${d < 10 ? d.toFixed(1) : Math.round(d).toLocaleString('en-GB')} km from ⟦js.from⟧, off this map.`); }
  noteFix(x, y, c, Math.min(now, p.timestamp || now)); meInit(); me.fix = {x, y}; me.dot.visible = me.ring.visible = true; me.L.off = false; if (first) me.at = [x, y]; const acc = Math.round(c.accuracy), z = alt(x, y), g2 = me.ring.geometry.attributes.position; Object.assign(me.L, {x, y, z});
  for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, u = clamp(x + Math.cos(a) * acc, 0, WX), v = clamp(y + Math.sin(a) * acc, 0, WY); g2.setXYZ(i, X(u), alt(u, v) - BASE + 2, Z(v)); } g2.needsUpdate = true;
  const rough = acc > 80, o = rough ? null : nearest(x, y, clamp(acc + 15, 25, 60)), v = c.speed; meText([o ? (o.t === 'lift' ? `On or near the ${o.n} lift` : `On or near ${o.n}, ${NAMES[o.c].toLowerCase()}`) : rough ? 'Rough position' : 'Off the mapped pistes', rough ? '' : fm(z), v > .7 ? Math.round(v * 3.6) + ' km/h' : '', `within ${acc} m`].filter(Boolean).join(', '), o ? (o.t === 'lift' ? LIFT : COL[o.c]) : null);
  if (first) { me.follow = true; goto(x, y, (ctl.getAzimuthalAngle() * -57.3 + 180 + 360) % 360, 38, clamp(acc * 4, 900, 6000)); } sig = ''; };
// A phone indoors often gets no satellite fix, so ask for a quick network position first, then switch to precise GPS.
// Chrome treats every request on a page as precise once one is, so the two modes take turns rather than run together.
const meHelp = 'No position yet. Check that Location is on in your phone’s quick settings, and that Chrome may use precise location (Android Settings, Apps, Chrome, Permissions).';
const meErr = e => { if (!me.on) return; if (e.code === 1) { meStop(); meText('Location is blocked. Tap the icon left of the web address, choose Permissions, allow Location, then try again.'); } else if (!me.fix && !me.ts) { if (e.code === 2 || Date.now() - me.t0 > 24000) meText(meHelp); } };
const meWatch = fine => { navigator.geolocation.clearWatch(me.id); clearTimeout(me.turn); me.fine = fine; me.id = navigator.geolocation.watchPosition(meFix, meErr, {enableHighAccuracy:fine, maximumAge:fine ? 1000 : 60000, timeout:fine ? 20000 : 12000}); me.turn = setTimeout(() => { if (me.on && !me.ts) { if (Date.now() - me.t0 > 24000) meText(meHelp); meWatch(!fine); } else if (me.on && !fine) meWatch(true); }, fine ? 14000 : 10000); };
const meStart = () => { Object.assign(me, {on:true, ts:0, acc:0, seen:0, t0:Date.now()}); $('gps').setAttribute('aria-pressed', true); meText('Finding you…'); let went = false; const go = () => { if (!went && me.on) { went = true; meWatch(true); } }; navigator.geolocation.getCurrentPosition(p => { meFix(p); go(); }, e => { meErr(e); go(); }, {enableHighAccuracy:false, maximumAge:300000, timeout:9000}); me.turn = setTimeout(go, 11000); wake(); };
const meStop = () => { navigator.geolocation.clearWatch(me.id); clearTimeout(me.turn); me.on = me.follow = false; me.fix = null; if (me.dot) me.dot.visible = me.ring.visible = false; if (me.L) me.L.off = true; if (me.lock) me.lock.release().catch(() => 0); me.lock = null; $('gps').setAttribute('aria-pressed', false); meText(''); sig = ''; };
const wake = async () => { try { if (me.on && !me.auto && navigator.wakeLock && document.visibilityState === 'visible') me.lock = await navigator.wakeLock.request('screen'); } catch (e) {} };
document.addEventListener('visibilitychange', wake);
// first press: start. Pressed again after you have moved the map: come back to me. Pressed while following: stop.
$('gps').hidden = !gpsOk;
$('gps').onclick = () => { if (!/^http/.test(location.protocol)) return meText('Chrome never gives GPS to a file opened from the phone, so there is no setting to change. Open this page from an https address instead.'); if (!me.on) { me.auto = me.no = false; meStart(); } else if (me.fix && !me.follow) { me.follow = true; me.at = [ctl.target.x + WX / 2, WY / 2 - ctl.target.z]; fly = null; } else { me.no = true; meStop(); } };
cv.addEventListener('pointerdown', () => { me.touch = [ctl.target.x, ctl.target.z]; });
cv.addEventListener('pointerup', () => { if (me.follow && me.touch && Math.hypot(ctl.target.x - me.touch[0], ctl.target.z - me.touch[1]) > 40 && me.panned) me.follow = false; me.panned = false; });
cv.addEventListener('pointermove', () => { if (fingers.size > 1) me.panned = true; });
const stepMe = dt => { if (!me.fix) return; const k = Math.min(1, dt * 2.5), a = me.at; a[0] = lerp(a[0], me.fix.x, k); a[1] = lerp(a[1], me.fix.y, k); const h = alt(...a); me.dot.position.set(X(a[0]), (h - BASE + 3) * EX, Z(a[1])); me.L.x = a[0]; me.L.y = a[1]; me.L.z = h; if (me.follow && !fly && !ski && !gaze && fingers.size < 1) { const dx = (X(a[0]) - ctl.target.x) * k, dz = (Z(a[1]) - ctl.target.z) * k; ctl.target.x += dx; ctl.target.z += dz; cam.position.x += dx; cam.position.z += dz; } };

/*<turn.js>*/
/*<diary.js>*/
/*<route.js>*/
/*<after.js>*/
/* ---------- loop ---------- */
const size = () => { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); cv.style.width = w + 'px'; cv.style.height = h + 'px'; cam.aspect = w / h; cam.updateProjectionMatrix(); };
const ro = new ResizeObserver(size); ro.observe(stage); size();
goto(...VIEWS['Whole resort'], true); ctl.update();
let was = performance.now();
const frame = now => {
  const dt = Math.min(.1, (now - was) / 1000); was = now;
  zoomTo(); stepMe(dt);
  if (gaze) stepGaze();
  else if (ski) stepSki(dt);
  else if (fly) { const t = clamp((now - fly.s) / 1500, 0, 1), e = t * t * (3 - 2 * t); cam.position.lerpVectors(fly.p0, fly.p1, e); ctl.target.lerpVectors(fly.t0, fly.t1, e); cam.position.y += Math.sin(Math.PI * e) * fly.p0.distanceTo(fly.p1) * .1; if (t >= 1) fly = null; }
  else { ctl.target.x = clamp(ctl.target.x, -WX / 2, WX / 2); ctl.target.z = clamp(ctl.target.z, -WY / 2, WY / 2); const y = lerp(ctl.target.y, groundY(ctl.target.x, ctl.target.z), .15), d = y - ctl.target.y; ctl.target.y = y; cam.position.y += d; }
  stepTurn(dt); if (gaze) ; else if (ski) cam.lookAt(ctl.target); else ctl.update();
  if (fly || ski || fingers.size < 2) lastD = cam.position.distanceTo(ctl.target);
  const c = cam.position, inside = Math.abs(c.x) < WX / 2 && Math.abs(c.z) < WY / 2; if (inside) c.y = Math.max(c.y, groundY(c.x, c.z) + clamp(c.distanceTo(ctl.target) * .12, 2.2, 14));
  cam.near = gaze ? .8 : clamp(c.distanceTo(ctl.target) * .02, .6, ⟦js.target⟧); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (show.lifts) { moveCars(calm ? 0 : now / 1000); moveArrows(calm ? 0 : dt); for (const d of discs) d.visible = !shut(d.userData) && !away(d.userData), d.scale.set(.021, .021 / EX, 1); }
  stepAir(now, dt); stepTips(now); readout(); if ($('sheet').hidden) renderer.render(scene, cam);
  const s = [c.x, c.y, c.z, ctl.target.x, ctl.target.z].map(v => v.toFixed(1)).join() + JSON.stringify(show) + JSON.stringify(on) + (sel ? sel.n : '') + stage.clientWidth + card.hidden + EX + (gaze ? gaze.p.toFixed(3) + gaze.f.toFixed(1) : ''); if (s !== sig) { sig = s; place(); $('north').firstChild.style.transform = `rotate(${(ctl.getAzimuthalAngle() * 57.3).toFixed(0)}deg)`; }
  if (!window.__hold) requestAnimationFrame(frame);
};
setAir(); load.remove(); refresh(); refreshWx(); refreshSnow(); window.__map = {get status() { return status; }, set status(v) { status = v; }, set calm(v) { setCalm(v); }, setPlan, getNet, search, findWay, startsAt, showWay, showBest, bestRuns, setLevel, goHome, setOut, warnHome, snowGuess, snowRun, slopeAt, snowDay, hoursOf, sunSpot, eats, wcs, stepsOf, get trip() { return trip; }, get best() { return best; }, get aim() { return aim; }, get sel() { return sel; }, get plan() { return plan; }, guess, around, note, noteFix, facer, onPhone, pointing, startRec, stopRec, diary, showDay, get log() { return log; }, get rode() { return rode; }, get done() { return done; }, meFix, G, scene, startGaze, stopGaze, planetAt, azOf, get gaze() { return gaze; }, WX, WY, AIR, setAir, stepAir, get wx() { return wx; }, setWx:j => { wx = j && digest(j); setAir(); skyPanel(); }, SK, setOff, castFor, sunny, sunAt, seenAt, altDeg, relief, sweep, WIDE, sunCurve, get off() { return off; }, get playing() { return playing; }, get wq() { return wq; }, wxFor, carriers, readLive, LIVE, snowDepth, snowCover, facingAt, refreshSnow, get snow() { return snow; }, useStatus, refresh, bul, me, ctl, hit, alt, openPlan, playLoop, home, route, goto, VIEWS, pick, pistes, lifts, startSki, frame, cam, renderer, stepSki, get ski() { return ski; }}; requestAnimationFrame(frame);
})();

