// Reads the resort's public bulletin page and writes status.json: what is open, scheduled or closed.
// Exits with an error, and writes nothing, if the page no longer looks as expected, so the map keeps its last good status.
import { readFile, writeFile } from 'node:fs/promises';
const URL_ = 'https://bulletinv3.lumiplan.pro/bulletin.php?station=isola-2000&lang=fr&isSoir=false&isMarge=false';
const [, , out = 'status.json', local] = process.argv;
const ENT = {amp:'&', lt:'<', gt:'>', quot:'"', apos:"'", nbsp:' ', agrave:'à', eacute:'é', egrave:'è', ecirc:'ê', ccedil:'ç', ocirc:'ô'};
const text = s => s.replace(/&#x([\da-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d)).replace(/&(\w+);/g, (m, n) => ENT[n] ?? m);
// page order: every piece of text, and every picture as <file-name>
export const tokens = html => [...html.replace(/<!--[\s\S]*?-->|<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ').matchAll(/<img\b[^>]*?\ssrc\s*=\s*["']?([^"'\s>]+)[^>]*>|<[^>]+>|([^<]+)/gi)]
  .map(m => m[1] ? '<' + m[1].split(/[?#]/)[0].split('/').pop().replace(/\.(svg|png|jpe?g|webp)$/i, '') + '>' : m[2] ? text(m[2]).replace(/\s+/g, ' ').trim() : '').filter(Boolean).join(' ');
export const parse = t => {
  const at = t.match(/jour le (\d\d)\/(\d\d)\/(\d{4}) à (\d\d):(\d\d)/), items = {lift:{}, piste:{}, park:{}};
  for (const m of t.matchAll(/<([A-Z0-9_]+)> ([^<]+?)(?: (\d\d:\d\d) - (\d\d:\d\d)(?: ([^<]*?))?)? <([A-Za-z_]+)> <lp_runway_trail_(\w+)>/g)) {
    const kind = /^DOWNHILL/.test(m[1]) ? 'piste' : /LIFT|GONDOLA|CARPET|FUNI/.test(m[1]) || /^FUNI/.test(m[2]) ? 'lift' : /PARK|BOARDER/.test(m[1]) ? 'park' : null; if (!kind) continue;
    const o = {s:m[7]}; if (m[3]) { o.a = m[3]; o.z = m[4]; } if (m[5]) o.m = m[5].slice(0, 160); if (/groomed/i.test(m[6])) o.g = /^not/i.test(m[6]) ? 0 : 1; if (kind === 'piste') o.c = m[1].replace('DOWNHILL_SKIING_', '').toLowerCase(); items[kind][m[2].trim()] = o;
  }
  return {at: at && `${at[3]}-${at[2]}-${at[1]}T${at[4]}:${at[5]}`, items};
};
let html;
if (local) html = await readFile(local, 'utf8');
else { const r = await fetch(URL_, {headers:{'user-agent':'isola-2000-map (personal ski map, 2 requests a day; github.com/theogoogle/isola-2000-map)', accept:'text/html'}, signal:AbortSignal.timeout(45000)}); if (!r.ok) throw Error('Bulletin answered ' + r.status); html = await r.text(); }
const s = parse(tokens(html)), n = k => Object.keys(s.items[k]).length;
console.log(`bulletin ${s.at}: ${n('piste')} pistes, ${n('lift')} lifts, ${n('park')} parks`);
if (!s.at || n('piste') < 30 || n('lift') < 12) { console.log(tokens(html).slice(0, 1500)); throw Error('The bulletin page does not look as expected, so nothing was saved.'); }
s.read = new Date().toISOString();
await writeFile(out, JSON.stringify(s, null, 1) + '\n');
