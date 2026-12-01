// Renders the "Now playing" banner GIF for a theme song: equalizer bars bouncing on the song's beat beside
// the title. One seamless loop of 8 beats. Frames are SVG, rasterised with rsvg-convert and encoded with
// ImageMagick (no ffmpeg needed).
// Usage: node banner.mjs <song.toml> "<title>" "<mr ref>" <out.gif>
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const run = promisify(execFile);
const [cfgPath, title, ref, out] = process.argv.slice(2);
if (!out) { console.error('usage: node banner.mjs <song.toml> "<title>" "<mr ref>" <out.gif>'); process.exit(1); }
const cfg = fs.readFileSync(cfgPath, 'utf8');
const bpm = Number(cfg.match(/^bpm = (\d+)/m)?.[1] ?? 160);
const key = cfg.match(/^keyscale = "(.+)"/m)?.[1] ?? '';
const secs = Number(cfg.match(/^duration = (\d+)/m)?.[1] ?? 120);
const tag = cfg.match(/^# tag: (.+)$/m)?.[1] ?? 'post-hardcore';
const band = cfg.match(/^# band: (.+)$/m)?.[1]?.trim() ?? '';

const W = 800, H = 180, FPS = 25, BEATS = 8;
const loop = (60 / bpm) * BEATS, N = Math.round(loop * FPS);
const C = { bg: '#121016', ink: '#f3eff2', dim: '#8a8291', faint: '#5d5662', red: '#e0344f', amber: '#f0b43c', green: '#3fcf8e', off: '#262229' };
const DISPLAY = "'Arial Black', Impact, 'Helvetica Neue', sans-serif";
const MONO = "Menlo, 'SF Mono', monospace";
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const len = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;

// Every motion term repeats a whole number of times per loop, so the last frame meets the first.
function level(i, f) {
  const ph = (2 * Math.PI * f) / N;
  const beat = (f / N) * BEATS % 1, kick = Math.pow(1 - beat, 3);
  const w = 0.5 * Math.sin(ph * 2 + i * 1.7) + 0.3 * Math.sin(ph * 4 + i * 0.9) + 0.2 * Math.sin(ph * 8 + i * 2.3);
  return Math.max(1, Math.min(11, Math.round(5 + 4 * w + 3 * kick * (i % 4 === 0 ? 1 : 0.55))));
}

function frame(f) {
  const n = 24, bw = 10, gap = 4, x0 = W - 32 - n * (bw + gap) + gap, base = 148;
  const beat = (f / N) * BEATS % 1, kick = Math.pow(1 - beat, 3);
  let bars = '', glow = '';
  for (let i = 0; i < n; i++) {
    const lvl = level(i, f);
    for (let k = 0; k < 11; k++) {
      const on = k < lvl, col = k > 8 ? C.red : k > 5 ? C.amber : C.green, x = x0 + i * (bw + gap), y = base - k * 11;
      bars += `<rect x="${x}" y="${y}" width="${bw}" height="7.5" fill="${on ? col : C.off}"/>`;
      if (on) glow += `<rect x="${x}" y="${y}" width="${bw}" height="7.5" fill="${col}"/>`;
    }
  }
  // Title fits left of the bars (x 31–424): one line when it fits at 44 px, else two balanced lines, smaller.
  const up = (title.length > 40 ? title.slice(0, 39) + '…' : title).toUpperCase(), CH = 0.8, ROOM = 390;
  let lines = [up], size = 44;
  if (up.length * CH * 44 > ROOM) {
    const words = up.split(' ');
    let best = [up, ''], worst = Infinity;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), m = Math.max(a.length, b.length);
      if (m < worst) { worst = m; best = [a, b]; }
    }
    lines = best[1] ? best : [up];
    size = Math.min(lines.length > 1 ? 34 : 44, ROOM / (Math.max(...lines.map(l => l.length)) * CH));
  }
  const dy = lines.length > 1 ? 18 : 0;
  const titleSvg = lines.map((l, i) => `<text x="31" y="${(lines.length > 1 ? 82 + i * (size + 2) : 102).toFixed(1)}" font-family="${DISPLAY}" font-size="${size.toFixed(1)}" fill="${C.ink}">${esc(l)}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><filter id="g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter></defs>
  <rect width="${W}" height="${H}" fill="${C.bg}"/>
  <g filter="url(#g)" opacity="0.7">${glow}</g>${bars}
  <circle cx="38" cy="43" r="${(4 + 1.5 * kick).toFixed(2)}" fill="${C.red}"/>
  <text x="48" y="47" font-family="${MONO}" font-size="12" font-weight="700" fill="${C.red}">NOW PLAYING</text>
  <text x="150" y="47" font-family="${MONO}" font-size="${band.length > 24 ? 10 : 12}" fill="${C.dim}">${esc(ref)}${band ? ` · by ${esc(band.length > 36 ? band.slice(0, 35) + "…" : band)}` : ""}</text>
  ${titleSvg}
  <text x="33" y="${128 + dy}" font-family="${MONO}" font-size="12" fill="${C.dim}">${esc(tag)} · ${bpm} BPM · ${esc(key)} · ${len}</text>
  <text x="33" y="${149 + dy - (dy ? 4 : 0)}" font-family="${MONO}" font-size="12" fill="${C.faint}">▶ press play below for sound</text>
</svg>`;
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mr-song-banner-'));
const pngs = [];
for (let f = 0; f < N; f += 8) {
  await Promise.all(Array.from({ length: Math.min(8, N - f) }, async (_, j) => {
    const k = f + j, svg = path.join(dir, `f${String(k).padStart(4, '0')}.svg`);
    fs.writeFileSync(svg, frame(k));
    await run('rsvg-convert', ['-z', '2', '-o', svg.replace(/svg$/, 'png'), svg]);
    pngs[k] = svg.replace(/svg$/, 'png');
  }));
}
// -delay is in 1/100 s; -loop 0 repeats forever.
await run('magick', ['-delay', String(Math.round(100 / FPS)), ...pngs, '-loop', '0', '-dither', 'None', '-colors', '96',
  '-layers', 'OptimizeTransparency', out], { maxBuffer: 1 << 26 });
fs.rmSync(dir, { recursive: true, force: true });
console.log(`${path.basename(out)}  ${N} frames  ${(loop).toFixed(2)} s loop  ${Math.round(fs.statSync(out).size / 1024)} KB`);
