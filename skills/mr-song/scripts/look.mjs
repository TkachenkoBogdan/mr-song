// Renders the MR's funny look GIF folded in the MR under the look's name, drawn at random (seeded by the MR number) from 15 looks:
// lineup, mixtape, tee, cover, program, setlist, laminate, away, cdr, flyer, marquee, vanmap, guestlist, scrobbles,
// pricelist. The jokes come from look.json, written per MR; tracklists, tour dates and charts come from the song
// history (~/.cache/mr-song/history.json).
// Usage: node look.mjs <look.json> <out.gif> [--look <name>] [--reroll N]

// look.json: {
//   "iid": 42, "ref": "!42", "title": "Call Me Ledger", "bpm": 176, "key": "G minor", "length": "2:00",
//   "bands": ["5 support acts: phrases from the MR, biggest first"],
//   "poster_footer": "one line of door/venue jokes from the MR's facts",
//   "tape_note": "one handwritten warning about what the MR is really about",
//   "tee_logo": "2-4 letters", "tee_back": "one line for the back of the shirt",
//   "sessions": "the <noun> sessions"
// }
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const run = promisify(execFile);
const args = process.argv.slice(2);
const [specPath, out] = args;
if (!out) { console.error('usage: node look.mjs <look.json> <out.gif> [--look name] [--reroll N]'); process.exit(1); }
const opt = k => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const S = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const HISTORY = path.join(os.homedir(), '.cache/mr-song/history.json');
const history = fs.existsSync(HISTORY) ? JSON.parse(fs.readFileSync(HISTORY, 'utf8')) : [];
// Earlier songs first, this MR last; one entry per MR.
const songs = [...history.filter(h => h.ref !== S.ref), { ref: S.ref, title: S.title }];

const LOOKS = ['lineup', 'mixtape', 'tee', 'cover', 'program', 'setlist', 'laminate', 'away', 'cdr', 'flyer',
  'marquee', 'vanmap', 'guestlist', 'scrobbles', 'pricelist'];
function seeded(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 2 ** 32; }
// What each look is, for the fold's title in the MR ("<details><summary>Backstage pass</summary>").
const TITLES = { lineup: 'Festival poster', mixtape: 'Mixtape', tee: 'Tour tee', cover: 'Album cover',
  program: 'Running order', setlist: 'Setlist', laminate: 'Backstage pass', away: 'Away message', cdr: 'Burned CD',
  flyer: 'Gig flyer', marquee: 'Venue marquee', vanmap: 'Tour van route', guestlist: 'Guest list',
  scrobbles: 'Top tracks', pricelist: 'Merch price board' };
const look = opt('--look') ?? LOOKS[Math.floor(seeded(`${S.iid}:${opt('--reroll') ?? 0}`) * LOOKS.length)];
if (!LOOKS.includes(look)) { console.error(`unknown look ${look}`); process.exit(1); }

const FPS = 12, TAU = 2 * Math.PI;
const DISPLAY = "'Arial Black', Impact, sans-serif";
const MONO = "Menlo, 'SF Mono', monospace";
const SANS = "Verdana, Tahoma, sans-serif";
const HAND = "'Marker Felt', 'Comic Sans MS', 'Chalkboard SE', cursive";
const C = { bg: '#121016', ink: '#f3eff2', dim: '#8a8291', red: '#e0344f', amber: '#f0b43c', sleeve: '#ece5da', soot: '#1b1820', paper: '#efe6d2' };
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const fit = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s));

const DRAW = {
  lineup: { w: 800, h: 300, frames: FPS * 3, draw(p) {
    const b = S.bands ?? [];
    const slot = [[400, 146, 24], [200, 180, 20], [600, 180, 20], [230, 216, 15], [560, 216, 15]];
    const support = slot.map(([x, y, sz], i) => b[i] ? `<text x="${x}" y="${y}" text-anchor="middle" font-family="${DISPLAY}" font-size="${sz}" fill="${C.soot}">${esc(fit(b[i], i ? 26 : 34))}</text>` : '').join('');
    let stars = ''; for (let s = 0; s < 14; s++) stars += `<circle cx="${40 + s * 55}" cy="${264 + (s % 2) * 6}" r="${(4 + 2 * Math.sin(p * TAU + s)).toFixed(1)}" fill="${C.amber}"/>`;
    const pulse = 1 + 0.03 * Math.sin(p * TAU * 6);
    return `<rect width="800" height="300" fill="#f2d24b"/><rect x="10" y="10" width="780" height="280" fill="none" stroke="${C.soot}" stroke-width="4"/>
      <text x="400" y="50" text-anchor="middle" font-family="${MONO}" font-size="14" font-weight="700" fill="${C.soot}">THE MERGE REQUEST TOUR 2007 · ALL AGES · ONE DAY ONLY: ${esc(S.ref)}</text>
      <text x="400" y="104" text-anchor="middle" font-family="${DISPLAY}" font-size="${(46 * pulse).toFixed(1)}" fill="${C.red}">${esc(fit(S.title.toUpperCase(), 24))}</text>
      ${support}<text x="400" y="246" text-anchor="middle" font-family="${MONO}" font-size="12" fill="${C.soot}">${esc(fit(S.poster_footer, 100))}</text>${stars}`;
  } },
  mixtape: { w: 800, h: 300, frames: FPS * 2, draw(p) {
    const reel = cx => { let sp = ''; for (let i = 0; i < 6; i++) { const a = p * TAU + i * TAU / 6; sp += `<line x1="${cx}" y1="150" x2="${(cx + 20 * Math.cos(a)).toFixed(1)}" y2="${(150 + 20 * Math.sin(a)).toFixed(1)}" stroke="${C.sleeve}" stroke-width="4"/>`; }
      return `<circle cx="${cx}" cy="150" r="34" fill="#2a2230"/><circle cx="${cx}" cy="150" r="26" fill="${C.soot}"/>${sp}<circle cx="${cx}" cy="150" r="7" fill="${C.sleeve}"/>`; };
    const tracks = songs.slice(-4).map((s, i) => `${i + 1}. ${fit(s.title, 22)} (${s.ref})`);
    const rows = [tracks.slice(0, 2).join('   '), tracks.slice(2).join('   ')].filter(Boolean);
    return `<rect width="800" height="300" fill="${C.bg}"/>
      <rect x="150" y="30" width="500" height="240" rx="14" fill="#3a3340"/><rect x="175" y="50" width="450" height="150" rx="6" fill="${C.paper}"/>
      <text x="195" y="82" font-family="${HAND}" font-size="22" fill="${C.soot}">for the reviewer i ♥ · side A</text>
      <line x1="195" y1="92" x2="605" y2="92" stroke="${C.red}" stroke-width="2"/>
      <rect x="265" y="118" width="270" height="64" rx="32" fill="${C.bg}"/>${reel(300)}${reel(500)}
      ${rows.map((r, i) => `<text x="400" y="${222 + i * 19}" text-anchor="middle" font-family="${HAND}" font-size="14" fill="${C.sleeve}">${esc(r)}</text>`).join('')}
      <text x="400" y="${222 + rows.length * 19 + 6}" text-anchor="middle" font-family="${HAND}" font-size="13" fill="${C.dim}">${esc(fit(S.tape_note, 70))}</text>`;
  } },
  tee: { w: 400, h: 300, frames: FPS * 3, draw(p) {
    const r = 2 * Math.sin(p * TAU);
    const dates = songs.slice(-4).map((s, i, a) => ({ text: `${s.ref}  ${fit(s.title, 18)}${i === a.length - 1 ? '  ·  tonight' : ''}`, now: i === a.length - 1 }));
    return `<rect width="400" height="300" fill="${C.sleeve}"/><g transform="rotate(${r.toFixed(2)} 200 40)">
      <path d="M120 40 L160 26 Q200 46 240 26 L280 40 L320 84 L290 104 L276 92 L276 286 L124 286 L124 92 L110 104 L80 84 Z" fill="${C.soot}"/>
      <text x="200" y="88" text-anchor="middle" font-family="${DISPLAY}" font-size="30" fill="${C.red}">${esc(fit(S.tee_logo, 5))}</text>
      <text x="200" y="106" text-anchor="middle" font-family="${MONO}" font-size="8" fill="${C.ink}">THE MERGE REQUEST TOUR 2007</text>
      ${dates.map((d, i) => `<text x="200" y="${136 + i * 20}" text-anchor="middle" font-family="${MONO}" font-size="8" fill="${d.now ? C.amber : C.ink}">${esc(d.text)}</text>`).join('')}
      <text x="200" y="240" text-anchor="middle" font-family="${MONO}" font-size="7" fill="${C.dim}">(back) ${esc(fit(S.tee_back, 36))}</text></g>`;
  } },
  cover: { w: 320, h: 320, frames: Math.round((60 / (S.bpm || 160)) * 8 * 25), draw(p) {
    let birds = '';
    for (let b = 0; b < 7; b++) {
      const bx = 30 + ((b * 40 + p * 284) % 270), by = 52 + (b % 3) * 30 + 4 * Math.sin(TAU * (p * 2 + b / 7)), w = 6 + (b % 3) * 2, fl = 3 + 2 * Math.sin(TAU * (p * 6 + b / 3));
      birds += `<path d="M${bx - w} ${by} Q${bx - w / 2} ${by - fl} ${bx} ${by} Q${bx + w / 2} ${by - fl} ${bx + w} ${by}" stroke="${C.ink}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    }
    const ph = (p * 4) % 1; let pts = '';
    for (let x = 28; x <= 292; x += 2) { const d = x - 28 - ph * 264; pts += `${x},${(184 - (Math.abs(d) < 17 ? Math.sin(d / 2) * (17 - Math.abs(d)) * 1.1 : 0)).toFixed(1)} `; }
    const t = fit(S.title.toUpperCase(), 14), size = t.length > 11 ? 28 : 35;
    return `<rect width="320" height="320" fill="${C.sleeve}"/>
      <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2230"/><stop offset="1" stop-color="${C.bg}"/></linearGradient><filter id="g"><feGaussianBlur stdDeviation="2.5"/></filter></defs>
      <rect x="18" y="18" width="284" height="198" fill="url(#s)"/>${birds}
      <polyline points="${pts}" stroke="${C.red}" stroke-width="2" fill="none" filter="url(#g)"/><polyline points="${pts}" stroke="${C.red}" stroke-width="2" fill="none"/>
      <text x="16" y="258" font-family="${DISPLAY}" font-size="${size}" fill="${C.soot}">${esc(t)}</text>
      <text x="18" y="279" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${C.red}">${esc(S.ref)} · ${esc(fit(S.sessions, 30))}</text>
      <text x="18" y="296" font-family="${MONO}" font-size="10.5" fill="#6b6370">side a · ${esc(S.length)} · ${S.bpm} bpm</text>`;
  } },
  program: { w: 800, h: 340, frames: FPS * 7, draw(p) {
    const b = S.bands ?? [];
    const slots = [['18:00', 'Doors · pipeline goes green'], ['18:40', b[4]], ['19:25', b[3]], ['20:10', b[2]], ['20:55', b[1]],
      ['21:45', `${S.title.toUpperCase()} (headliner)`], ['23:00', 'Encore: Merge it']].filter(([, n]) => n);
    const now = Math.min(slots.length - 1, Math.floor(p * slots.length));
    const rows = slots.map(([t, n], i) => {
      const y = 112 + i * 30, on = i === now, head = n.includes('(headliner)');
      return `${on ? `<rect x="40" y="${y - 21}" width="720" height="28" fill="${C.red}" opacity="0.14"/><text x="48" y="${y}" font-family="${MONO}" font-size="12" font-weight="700" fill="${C.red}">▶</text>` : ''}
        <text x="68" y="${y}" font-family="${MONO}" font-size="14" font-weight="700" fill="${on ? C.red : C.soot}">${t}</text>
        <text x="140" y="${y}" font-family="${head ? DISPLAY : MONO}" font-size="${head ? 17 : 14}" fill="${on ? C.red : C.soot}">${esc(fit(n, 60))}</text>`;
    }).join('');
    return `<rect width="800" height="340" fill="${C.bg}"/><rect x="24" y="16" width="752" height="308" fill="${C.paper}"/>
      <text x="400" y="50" text-anchor="middle" font-family="${DISPLAY}" font-size="22" fill="${C.soot}">PROGRAM FOR THE EVENING</text>
      <text x="400" y="72" text-anchor="middle" font-family="${MONO}" font-size="11" fill="#6b6370">${esc(S.ref)} fest · ${esc(fit(S.sessions, 40))} · all ages</text>
      <line x1="40" y1="82" x2="760" y2="82" stroke="${C.soot}" stroke-width="1.5"/>${rows}
      <text x="400" y="314" text-anchor="middle" font-family="${MONO}" font-size="10.5" fill="#6b6370">${esc(fit(S.poster_footer, 110))}</text>`;
  } },
  // Setlist taped to the stage floor. The cut song gets struck through, the encore circled.
  setlist: { w: 400, h: 340, frames: FPS * 3, draw(p, k) {
  const songs = [...(S.bands ?? []).slice(1, 5).reverse(), S.title].map(t => fit(t, 26));
  const strike = Math.min(1, p * 2.2);
  const rows = songs.map((s, i) => `<text x="40" y="${96 + i * 34}" font-family="${HAND}" font-size="20" fill="#111">${i + 1}. ${esc(s)}</text>`).join('');
  const sw = 230 * strike;
  return `<rect width="400" height="340" fill="#232027"/>
    <g transform="rotate(${(-2 + 0.6 * Math.sin(TAU * p)).toFixed(2)} 200 170)">
      <rect x="22" y="22" width="356" height="300" fill="#f6f4ee"/>
      <rect x="150" y="10" width="100" height="26" fill="#3a3a3a" opacity=".92" transform="rotate(3 200 23)"/>
      <rect x="10" y="290" width="70" height="24" fill="#3a3a3a" opacity=".92" transform="rotate(-35 45 302)"/>
      <rect x="320" y="290" width="70" height="24" fill="#3a3a3a" opacity=".92" transform="rotate(35 355 302)"/>
      <text x="40" y="62" font-family="${HAND}" font-size="24" fill="${C.red}">${esc(S.ref)} · SETLIST</text>
      ${rows}
      <line x1="38" y1="${96 + 34 * 1 - 7}" x2="${38 + sw}" y2="${96 + 34 * 1 - 5}" stroke="#111" stroke-width="3"/>
      <ellipse cx="128" cy="${96 + songs.length * 34 - 6}" rx="98" ry="19" fill="none" stroke="${C.red}" stroke-width="2.5" stroke-dasharray="${(620 * Math.min(1, p * 1.6)).toFixed(0)} 700"/>
      <text x="40" y="${96 + songs.length * 34}" font-family="${HAND}" font-size="20" fill="${C.red}">ENCORE: Merge it</text>
      <text x="300" y="${96 + 34 * 1}" font-family="${HAND}" font-size="13" fill="#666">(cut, rebase)</text>
    </g>
    <rect width="400" height="340" fill="#fff" opacity="${(0.05 + 0.05 * Math.sin(TAU * p)).toFixed(3)}"/>`;
  } },
  // Backstage laminate swinging on its lanyard; the hologram strip shimmers.
  laminate: { w: 400, h: 340, frames: FPS * 3, draw(p, k) {
  const a = 7 * Math.sin(TAU * p), sh = -60 + 260 * p;
  return `<rect width="400" height="340" fill="#16141a"/>
    <defs><linearGradient id="h" x1="${sh}" y1="0" x2="${sh + 120}" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#9ff"/><stop offset=".33" stop-color="#f9f"/><stop offset=".66" stop-color="#ff9"/><stop offset="1" stop-color="#9ff"/></linearGradient></defs>
    <g transform="rotate(${a.toFixed(2)} 200 0)">
      <path d="M150 0 L185 110 M250 0 L215 110" stroke="${C.red}" stroke-width="9"/>
      <rect x="185" y="104" width="30" height="16" rx="3" fill="#888"/>
      <rect x="110" y="118" width="180" height="210" rx="10" fill="#fdfdfd" stroke="#ccc"/>
      <rect x="110" y="118" width="180" height="44" rx="10" fill="${C.red}"/><rect x="110" y="150" width="180" height="12" fill="${C.red}"/>
      <text x="200" y="148" text-anchor="middle" font-family="${DISPLAY}" font-size="20" fill="#fff">ALL ACCESS</text>
      <text x="200" y="222" text-anchor="middle" font-family="${DISPLAY}" font-size="54" fill="#111">${esc(S.tee_logo)}</text>
      <text x="200" y="248" text-anchor="middle" font-family="${MONO}" font-size="10.5" fill="#333">${esc(S.ref)} · ${esc(fit(String(S.sessions ?? '').replace(/^the /, ''), 18))}</text>
      <text x="200" y="266" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${C.red}">CREW: REVIEWERS</text>
      <rect x="126" y="282" width="148" height="30" fill="url(#h)" opacity=".85"/>
      <text x="200" y="302" text-anchor="middle" font-family="${MONO}" font-size="10" font-weight="700" fill="#333">VOID IF REBASED</text>
    </g>`;
  } },
  // AIM-style buddy list with an away message; a buddy signs on with the door sound.
  away: { w: 800, h: 280, frames: FPS * 4, draw(p, k) {
  const signOn = p > 0.4 && p < 0.8, cursor = k % 6 < 3 ? '|' : '';
  const nick = t => fit(String(t).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''), 18);
  const me = `xX${S.tee_logo}Xx`, first = `xX${fit(String(S.bands?.[1] ?? 'bandmate').replace(/[^A-Za-z0-9]/g, ''), 14)}Xx`;
  const buddies = [[first, 1], ...(S.bands ?? []).slice(2, 5).map((t, i) => [nick(t), i !== 1]), ['merge_or_die', 0]];
  const list = buddies.map(([n, on], i) => `<text x="44" y="${110 + i * 20}" font-family="${SANS}" font-size="12" fill="${on ? '#000' : '#999'}" ${i === 0 && signOn ? 'font-weight="bold"' : ''}>${esc(n)}${i === 3 ? ' (away)' : ''}</text>`).join('');
  return `<rect width="800" height="280" fill="#3a6ea5"/>
    <rect x="24" y="18" width="220" height="246" fill="#ece9d8" stroke="#0a246a"/>
    <rect x="24" y="18" width="220" height="22" fill="#0a246a"/><text x="32" y="34" font-family="${SANS}" font-size="12" font-weight="bold" fill="#fff">Buddy List</text>
    <rect x="34" y="48" width="200" height="24" fill="#fff8c4"/><text x="40" y="64" font-family="${SANS}" font-size="11" fill="#000">${esc(me)} · away</text>
    <text x="34" y="92" font-family="${SANS}" font-size="12" font-weight="bold" fill="#000">▾ Bandmates (3/5)</text>
    ${list}
    ${signOn ? `<rect x="34" y="214" width="200" height="40" fill="#fff" stroke="#0a246a"/><text x="42" y="230" font-family="${SANS}" font-size="11" fill="#000">${esc(first)}</text><text x="42" y="246" font-family="${SANS}" font-size="11" fill="#000">has signed on.</text>` : ''}
    <rect x="270" y="38" width="506" height="210" fill="#ece9d8" stroke="#0a246a"/>
    <rect x="270" y="38" width="506" height="22" fill="#0a246a"/><text x="278" y="54" font-family="${SANS}" font-size="12" font-weight="bold" fill="#fff">${esc(me)}'s Away Message</text>
    <rect x="284" y="72" width="478" height="160" fill="#fff" stroke="#7f9db9"/>
    <text x="298" y="98" font-family="${SANS}" font-size="13" fill="#00f" font-style="italic">♫ ${esc(S.title)} ♫</text>
    <text x="298" y="124" font-family="${SANS}" font-size="13" fill="#000">${esc(fit(String(S.tape_note ?? '').toLowerCase(), 62))}</text>
    <text x="298" y="146" font-family="${SANS}" font-size="13" fill="#000">merging ${esc(S.ref)} 2nite. dont IM me unless its about the pipeline</text>
    <text x="298" y="172" font-family="${SANS}" font-size="13" fill="${C.red}">&lt;3 ${esc(fit(String(S.bands?.[0] ?? S.title).toLowerCase(), 50))} &lt;3${cursor}</text>
    <text x="298" y="214" font-family="${SANS}" font-size="11" fill="#888">Away since: ${esc(fit(S.poster_footer ?? 'merge day', 60))}</text>`;
  } },
  // Burned CD-R, spinning, Sharpie on the label side.
  cdr: { w: 400, h: 320, frames: FPS * 2, draw(p, k) {
  const r = (p * 360).toFixed(1);
  return `<rect width="400" height="320" fill="#1d1b22"/>
    <defs><radialGradient id="d"><stop offset=".2" stop-color="#e8e8ea"/><stop offset=".6" stop-color="#c9ccd4"/><stop offset=".8" stop-color="#dfe3ea"/><stop offset="1" stop-color="#b6b9c2"/></radialGradient>
      <linearGradient id="rb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6a" stop-opacity="0"/><stop offset=".45" stop-color="#6cf" stop-opacity=".45"/><stop offset=".55" stop-color="#ff6" stop-opacity=".45"/><stop offset="1" stop-color="#6f9" stop-opacity="0"/></linearGradient></defs>
    <g transform="rotate(${r} 160 160)">
      <circle cx="160" cy="160" r="136" fill="url(#d)"/>
      <circle cx="160" cy="160" r="22" fill="#1d1b22"/><circle cx="160" cy="160" r="40" fill="none" stroke="#aaa" stroke-width="1"/>
      <text x="160" y="88" text-anchor="middle" font-family="${HAND}" font-size="28" fill="#111">${esc(fit(S.title.toUpperCase(), 16))}</text>
      <text x="160" y="112" text-anchor="middle" font-family="${HAND}" font-size="16" fill="#111">${esc(S.ref)} mix</text>
      <text x="160" y="232" text-anchor="middle" font-family="${HAND}" font-size="18" fill="${C.red}">DONT LOSE!!</text>
      <text x="160" y="254" text-anchor="middle" font-family="${HAND}" font-size="13" fill="#111">${esc(fit(S.tape_note ?? '', 30))}</text>
    </g>
    <circle cx="160" cy="160" r="136" fill="url(#rb)"/>
    <g transform="rotate(6 335 70)"><rect x="285" y="24" width="100" height="92" fill="#ffef7a"/>
      <text x="294" y="52" font-family="${HAND}" font-size="14" fill="#333">for the</text>
      <text x="294" y="72" font-family="${HAND}" font-size="14" fill="#333">reviewer ♥</text>
      <text x="294" y="98" font-family="${HAND}" font-size="11" fill="#777">play it loud</text></g>`;
  } },
  // Photocopied flyer on a telephone pole; tear-off tabs flutter.
  flyer: { w: 400, h: 360, frames: FPS * 3, draw(p, k) {
  let tabs = '';
  for (let i = 0; i < 7; i++) {
    if (i === 2 || i === 5) continue; // already torn off
    const x = 92 + i * 31, a = 5 * Math.sin(TAU * (p + i / 7));
    tabs += `<g transform="rotate(${a.toFixed(2)} ${x + 13} 286)"><rect x="${x}" y="286" width="27" height="64" fill="#e9e9e4" stroke="#bbb" stroke-dasharray="3 2"/>
      <text transform="translate(${x + 18} 346) rotate(-90)" font-family="${MONO}" font-size="10" fill="#222">${esc(S.ref)}</text></g>`;
  }
  return `<rect width="400" height="360" fill="#6b4a30"/>
    ${Array.from({ length: 9 }, (_, i) => `<rect x="${i * 46}" y="0" width="4" height="360" fill="#5a3d26"/>`).join('')}
    <rect x="80" y="18" width="240" height="268" fill="#e9e9e4"/>
    <rect x="80" y="18" width="240" height="268" fill="none" stroke="#999"/>
    <rect x="86" y="24" width="228" height="90" fill="#111"/>
    <text x="200" y="66" text-anchor="middle" font-family="${DISPLAY}" font-size="${S.title.length > 12 ? 19 : 30}" fill="#e9e9e4">${esc(fit(S.title.toUpperCase(), 17))}</text>
    <text x="200" y="96" text-anchor="middle" font-family="${MONO}" font-size="12" fill="#e9e9e4">LIVE AT ${esc(S.ref)}</text>
    <text x="200" y="140" text-anchor="middle" font-family="${DISPLAY}" font-size="13" fill="#111">w/ ${esc(fit(S.bands?.[1] ?? '', 22))}</text>
    <text x="200" y="160" text-anchor="middle" font-family="${DISPLAY}" font-size="13" fill="#111">${esc(fit(S.bands?.[2] ?? '', 24))}</text>
    <text x="200" y="180" text-anchor="middle" font-family="${DISPLAY}" font-size="13" fill="#111">${esc(fit(S.bands?.[3] ?? '', 24))}</text>
    <text x="200" y="214" text-anchor="middle" font-family="${MONO}" font-size="11" fill="#333">all ages · $0 · bring earplugs</text>
    <text x="200" y="234" text-anchor="middle" font-family="${MONO}" font-size="11" fill="#333">no stage diving into prod</text>
    <text x="200" y="262" text-anchor="middle" font-family="${HAND}" font-size="15" fill="${C.red}">tear one off ↓</text>
    <circle cx="92" cy="30" r="4" fill="#bbb"/><circle cx="308" cy="30" r="4" fill="#bbb"/>
    ${tabs}`;
  } },
  // Venue marquee: chasing bulbs, letterboard lines, a blinking SOLD OUT.
  marquee: { w: 800, h: 260, frames: FPS * 2, draw(p, k) {
  let bulbs = '';
  const pts = [];
  for (let x = 40; x <= 760; x += 24) pts.push([x, 22], [x, 238]);
  for (let y = 46; y <= 214; y += 24) pts.push([22, y], [778, y]);
  pts.forEach(([x, y], i) => { const on = (i + k) % 3 === 0; bulbs += `<circle cx="${x}" cy="${y}" r="5" fill="${on ? '#ffd65a' : '#5c4a1c'}"/>${on ? `<circle cx="${x}" cy="${y}" r="9" fill="#ffd65a" opacity=".25"/>` : ''}`; });
  const sold = k % 8 < 5;
  return `<rect width="800" height="260" fill="#120f14"/>
    <rect x="10" y="10" width="780" height="240" rx="8" fill="#2a1a1f"/>${bulbs}
    <rect x="44" y="44" width="712" height="172" fill="#f4f0e4"/>
    <text x="400" y="76" text-anchor="middle" font-family="${MONO}" font-size="16" font-weight="700" letter-spacing="6" fill="#111">TONIGHT ONLY · ${esc(S.ref)}</text>
    <text x="400" y="134" text-anchor="middle" font-family="${DISPLAY}" font-size="${S.title.length > 14 ? 36 : 52}" letter-spacing="4" fill="#111">${esc(fit(S.title.toUpperCase(), 22))}</text>
    <text x="400" y="170" text-anchor="middle" font-family="${MONO}" font-size="15" font-weight="700" letter-spacing="3" fill="#111">+ ${esc(fit(String(S.bands?.[1] ?? '').toUpperCase(), 20))} · ${esc(fit(String(S.bands?.[2] ?? '').toUpperCase(), 20))}</text>
    <text x="400" y="198" text-anchor="middle" font-family="${MONO}" font-size="12" letter-spacing="2" fill="#555">${esc(String(S.bpm))} BPM · ${esc(S.key.toUpperCase())} · ${esc(S.sessions.toUpperCase())}</text>
    ${sold ? `<g transform="rotate(-10 700 214)"><rect x="625" y="194" width="150" height="40" fill="${C.red}"/><text x="700" y="222" text-anchor="middle" font-family="${DISPLAY}" font-size="22" fill="#fff">SOLD OUT</text></g>` : ''}`;
  } },
  // Tour van map: the van drives the route through this repo's song MRs.
  vanmap: { w: 800, h: 300, frames: FPS * 4, draw(p, k) {
  const stops = songs.slice(-4).map((s, i) => ({ ...s, x: 110 + i * 190, y: i % 2 ? 190 : 120 }));
  stops.push({ ref: 'master', title: 'next stop', x: 750, y: 150 });
  const segs = stops.length - 1, t = p * segs, i = Math.min(segs - 1, Math.floor(t)), f = t - i;
  const vx = stops[i].x + (stops[i + 1].x - stops[i].x) * f, vy = stops[i].y + (stops[i + 1].y - stops[i].y) * f;
  const route = stops.map(s => `${s.x},${s.y}`).join(' ');
  const dots = stops.map((s, j) => {
    const now = s.ref === S.ref, last = j === stops.length - 1;
    return `<circle cx="${s.x}" cy="${s.y}" r="${now ? 9 : 6}" fill="${now ? C.red : last ? '#2d6a3e' : '#333'}"/>
      <text x="${s.x}" y="${s.y + (s.y > 150 ? 30 : -18)}" text-anchor="middle" font-family="${HAND}" font-size="15" fill="#222">${esc(s.ref)}${now ? ' · tonight' : ''}</text>
      <text x="${s.x}" y="${s.y + (s.y > 150 ? 48 : -36)}" text-anchor="middle" font-family="${MONO}" font-size="10" fill="#555">${esc(fit(s.title, 26))}</text>`;
  }).join('');
  return `<rect width="800" height="300" fill="#e8dcbc"/>
    <path d="M0 250 Q200 200 400 260 T800 230" stroke="#b9c9a3" stroke-width="40" fill="none" opacity=".5"/>
    <path d="M0 40 Q300 90 520 30 T800 60" stroke="#9fc1d3" stroke-width="16" fill="none" opacity=".5"/>
    <text x="24" y="30" font-family="${DISPLAY}" font-size="16" fill="#3a2f22">MERGE REQUEST TOUR 2026 · THE VAN ROUTE</text>
    <polyline points="${route}" fill="none" stroke="${C.red}" stroke-width="3" stroke-dasharray="8 7"/>
    ${dots}
    <g transform="translate(${vx.toFixed(1)} ${(vy - 14).toFixed(1)})">
      <rect x="-22" y="-12" width="44" height="22" rx="4" fill="#f4f0e4" stroke="#222" stroke-width="2"/>
      <rect x="8" y="-8" width="10" height="8" fill="#9fc1d3"/>
      <circle cx="-12" cy="11" r="5" fill="#222"/><circle cx="12" cy="11" r="5" fill="#222"/></g>
    <text x="24" y="286" font-family="${MONO}" font-size="11" fill="#5a4a35">gas money: 0 · nights slept in the van: every pipeline · next stop: master</text>`;
  } },
  // Door guest list on a clipboard; names get ticked one by one.
  guestlist: { w: 400, h: 360, frames: FPS * 4, draw(p, k) {
  const names = ['+1 reviewer', S.bands?.[3], S.bands?.[1], 'QA (2 approvals)', 'CI (always late)', 'whoever broke master'].filter(Boolean).map(n => fit(n, 22));
  const ticked = Math.floor(p * (names.length + 2));
  const rows = names.map((n, i) => {
    const y = 132 + i * 34;
    return `<rect x="70" y="${y - 16}" width="18" height="18" fill="none" stroke="#333" stroke-width="2"/>
      ${i < ticked ? `<path d="M72 ${y - 7} L79 ${y} L92 ${y - 20}" stroke="${C.red}" stroke-width="3.5" fill="none" stroke-linecap="round"/>` : ''}
      <text x="100" y="${y}" font-family="${HAND}" font-size="19" fill="#111">${esc(n)}</text>`;
  }).join('');
  return `<rect width="400" height="360" fill="#201d24"/>
    <rect x="40" y="30" width="320" height="320" rx="12" fill="#a0713f"/>
    <rect x="58" y="56" width="284" height="284" fill="#fbfaf6"/>
    <rect x="150" y="18" width="100" height="42" rx="8" fill="#b8b8bc"/><rect x="172" y="10" width="56" height="20" rx="6" fill="#8d8d92"/>
    <text x="72" y="92" font-family="${DISPLAY}" font-size="17" fill="#111">GUEST LIST · ${esc(S.ref)}</text>
    ${rows}
    <text x="72" y="${132 + names.length * 34 - 4}" font-family="${MONO}" font-size="10.5" fill="${C.red}">no list, no entry. no excuses.</text>`;
  } },
  // Weekly scrobble chart: last songs' bars grow, tonight's song climbs to number one.
  scrobbles: { w: 800, h: 300, frames: FPS * 3, draw(p, k) {
  const e = Math.min(1, p * 1.5), ease = 1 - Math.pow(1 - e, 3);
  const plays = songs.slice(-4).map((s, i) => s.ref === S.ref ? 176 : 60 + i * 23);
  const max = Math.max(...plays);
  const order = songs.slice(-4).map((s, i) => ({ ...s, n: plays[i] })).sort((a, b) => b.n - a.n);
  const rows = order.map((s, i) => {
    const y = 78 + i * 50, w = 390 * (s.n / max) * ease, now = s.ref === S.ref;
    return `<text x="30" y="${y + 22}" font-family="${DISPLAY}" font-size="20" fill="${now ? C.red : '#999'}">${i + 1}</text>
      <text x="62" y="${y + 14}" font-family="${SANS}" font-size="13" font-weight="bold" fill="#222">${esc(fit(s.title, 26))}</text>
      <text x="62" y="${y + 30}" font-family="${MONO}" font-size="10.5" fill="#888">${esc(s.ref)}${now ? ' · ▲ NEW' : ''}</text>
      <rect x="290" y="${y + 6}" width="${w.toFixed(1)}" height="22" fill="${now ? C.red : '#d9cfd2'}"/>
      <text x="${(296 + w).toFixed(1)}" y="${y + 22}" font-family="${MONO}" font-size="11" fill="#555">${Math.round(s.n * ease)} plays</text>`;
  }).join('');
  return `<rect width="800" height="300" fill="#fbf8f8"/>
    <rect width="800" height="48" fill="#222"/>
    <text x="30" y="31" font-family="${DISPLAY}" font-size="17" fill="#fff">SCROBBLED THIS WEEK · TOP TRACKS</text>
    <text x="770" y="31" text-anchor="end" font-family="${MONO}" font-size="11" fill="#aaa">all plays by reviewers</text>
    ${rows}`;
  } },
  // Merch price board, Sharpie on cardboard; LAST ONES blinks and a star wiggles.
  pricelist: { w: 800, h: 300, frames: FPS * 2, draw(p, k) {
  const items = [[`TEE (${S.tee_logo})`, '$20'], ['HOODIE', '$35'], [`BURNED CD (${S.ref})`, '$5'], ['WRISTBAND', '$3'], ['REBASE', 'FREE'], ['APPROVAL', 'priceless']];
  const rows = items.map(([n, $], i) => {
    const col = i < 3 ? 0 : 1, y = 108 + (i % 3) * 46, x = 50 + col * 360;
    return `<text x="${x}" y="${y}" font-family="${HAND}" font-size="24" fill="#111">${esc(n)}</text>
      <text x="${x + 320}" y="${y}" text-anchor="end" font-family="${HAND}" font-size="24" fill="${$ === 'FREE' ? C.red : '#111'}">${esc($)}</text>`;
  }).join('');
  const s = 1 + 0.08 * Math.sin(TAU * p * 2);
  return `<rect width="800" height="300" fill="#2a2420"/>
    <rect x="20" y="16" width="760" height="268" fill="#c89f6a"/>
    <path d="M20 120 L780 126" stroke="#b38a57" stroke-width="2"/>
    <text x="50" y="62" font-family="${HAND}" font-size="${S.title.length > 12 ? 26 : 36}" fill="#111">MERCH · ${esc(fit(S.title.toUpperCase(), 28))}</text>
    ${rows}
    <text x="50" y="262" font-family="${HAND}" font-size="17" fill="#3a2a1a">cash + approvals only · ${esc(fit(S.tee_back ?? "", 50))}</text>
    ${k % 6 < 4 ? `<text x="740" y="62" text-anchor="end" font-family="${HAND}" font-size="22" fill="${C.red}">LAST ONES!!</text>` : ''}
    <g transform="translate(590 50) scale(${s.toFixed(3)})"><path d="M0 -18 L5 -5 L19 -5 L8 3 L12 17 L0 9 L-12 17 L-8 3 L-19 -5 L-5 -5 Z" fill="none" stroke="${C.red}" stroke-width="2.5"/></g>`;
  } },
};

const L = DRAW[look];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), `mr-song-look-`)), pngs = [];
for (let f = 0; f < L.frames; f += 8) {
  await Promise.all(Array.from({ length: Math.min(8, L.frames - f) }, async (_, j) => {
    const k = f + j, svg = path.join(dir, `f${String(k).padStart(4, '0')}.svg`);
    fs.writeFileSync(svg, `<svg xmlns="http://www.w3.org/2000/svg" width="${L.w}" height="${L.h}">${L.draw(k / L.frames, k)}</svg>`);
    await run('rsvg-convert', ['-z', '2', '-o', svg.replace(/svg$/, 'png'), svg]);
    pngs[k] = svg.replace(/svg$/, 'png');
  }));
}
const fps = look === 'cover' ? 25 : FPS;
await run('magick', ['-delay', String(Math.round(100 / fps)), ...pngs, '-loop', '0', '-dither', 'None', '-colors', '64',
  '-layers', 'OptimizeTransparency', out], { maxBuffer: 1 << 26 });
fs.rmSync(dir, { recursive: true, force: true });
// attach.py reads the title from <out>.title.
fs.writeFileSync(`${out}.title`, TITLES[look]);
console.log(`look: ${look} (${TITLES[look]})  ${path.basename(out)}  ${L.frames} frames  ${Math.round(fs.statSync(out).size / 1024)} KB`);
