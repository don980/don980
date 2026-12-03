// REVIV — Wedding Wellness: pure function of time. window.seek(t) paints frame t (see lib/motion.js).
// Timing is in beats (u) on the measured 120 bpm grid; docs/shotlist.md is the plan this file follows.
import * as M from './lib/motion.js';

const { W, H, FORMAT, E, prog, lerp, clamp, fitSize, springU, SPRING, wobble, font, layout, glyph, text, fill, cover, rrect } = M;

// Brand tokens (assets/brand.json): REVIV blue, white, black. Blue is the one accent.
const C = { blue: '#0B20B6', white: '#FFFFFF', black: '#0A0A0A', mist: '#F3F4FB', grey: '#6B6F80' };
const DISPLAY = 'Display', UI = 'UI';
const P = FORMAT.portrait;
const S = FORMAT.safe;

// Every visual accent: [beat, label, sfx, opts]. sfx.mjs voices each one.
const HITS = [
  [0, 'rings draw', 'impact'],
  [1, 'YOUR', 'pop', { pitch: 'C6' }],
  [1.5, 'WEDDING', 'thud'],
  [2.5, 'PREP', 'pop', { pitch: 'F6' }],
  [4, 'wellness-focused pill', 'blip', { pitch: 'A5' }],
  [8, 'ring opens to water', 'whoosh', { len: 0.6, from: 400, to: 3000 }],
  [9, 'plenty of options', 'click'],
  [10.5, 'REVIV logo lands', 'bell', { pitch: 'F6' }],
  [14, 'black push up', 'whoosh', { len: 0.4, from: 2400, to: 500 }],
  [15, 'Glutathione', 'thud'],
  [16, 'Vitamin C', 'thud', { pitch: 70 }],
  [18, 'and more', 'tick'],
  [20, 'whip to hydration', 'whoosh', { len: 0.45, from: 600, to: 2600, pan: 0.3 }],
  [20, 'Hydromax lands', 'pop', { pitch: 'D6' }],
  [26, 'pan to energy', 'whoosh', { len: 0.45, from: 2600, to: 600, pan: -0.3 }],
  [26.5, 'Megaboost lands', 'pop', { pitch: 'F6' }],
  [27, 'Miniboost lands', 'pop', { pitch: 'A6' }],
  [31.6, 'end card', 'impact'],
  [32, 'logo', 'bell', { pitch: 'C7' }],
];

// ---------------------------------------------------------------- helpers
const logE = (a, b, p) => a * (b / a) ** clamp(p);

// A word whose glyphs spring up from behind a baseline mask (the line "cuts" the type in).
function riseWord(ctx, str, x, base, size, weight, color, u, u0, { align = 'left', track = -0.02, stagger = 0.025, fam = DISPLAY, exitU = null } = {}) {
  const f = font(size, weight, fam);
  const L = layout(ctx, str, f, track * size);
  const x0 = align === 'center' ? x - L.width / 2 : align === 'right' ? x - L.width : x;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, base - size * 1.15, W, size * 1.15 + L.desc + size * 0.08); ctx.clip();
  L.glyphs.forEach((g, j) => {
    const k = springU(u, u0 + j * stagger, SPRING.snappy || SPRING.bouncy);
    if (k <= 0) return;
    let dy = (1 - k) * size * 1.1;
    if (exitU != null) dy -= E.inCubic(prog(u, exitU + j * 0.015, exitU + 0.5 + j * 0.015)) * size * 1.2;
    glyph(ctx, g.ch, x0 + g.cx, base + dy, f, color);
  });
  ctx.restore();
  return L.width;
}

function rings(ctx, cx, cy, r, u, color, lw) {
  // two interlocking rings, drawn on with a stroke sweep (the wedding motif)
  const d1 = E.outCubic(prog(u, -0.2, 1.2)), d2 = E.outCubic(prog(u, 0.3, 1.7));
  ctx.save(); ctx.lineWidth = lw; ctx.strokeStyle = color; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx - r * 0.42, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * d1); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx + r * 0.42, cy, r, Math.PI / 2, Math.PI / 2 + Math.PI * 2 * d2); ctx.stroke();
  ctx.restore();
}

function pill(ctx, str, x, y, size, bg, fg, k, { align = 'left', fam = DISPLAY, weight = 900, track = 0.02 } = {}) {
  if (k <= 0) return 0;
  const f = font(size, weight, fam);
  const L = layout(ctx, str, f, track * size);
  const padX = size * 0.5, h = size * 1.45, w = L.width + padX * 2;
  const x0 = align === 'center' ? x - w / 2 : x;
  ctx.save();
  ctx.translate(x0 + w / 2, y + h / 2); ctx.scale(k, k); ctx.translate(-(x0 + w / 2), -(y + h / 2));
  rrect(ctx, x0, y, w, h, h / 2); ctx.fillStyle = bg; ctx.fill();
  text(ctx, str, x0 + padX, y + h / 2 + L.asc / 2 - size * 0.02, f, fg, 'left', track * size);
  ctx.restore();
  return w;
}

function logo(ctx, img, cx, cy, w, k = 1) {
  if (!img || k <= 0) return;
  const h = (w * 15) / 124;
  ctx.save(); ctx.globalAlpha = clamp(k);
  ctx.translate(cx, cy); ctx.scale(lerp(0.85, 1, k), lerp(0.85, 1, k));
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function bag(ctx, img, cx, cy, h, u, u0, bobSeed = 0) {
  if (!img) return;
  const k = springU(u, u0, SPRING.bouncy);
  if (k <= 0) return;
  const w = (h * img.width) / img.height;
  const bob = Math.sin((u - u0) * 0.9 + bobSeed) * h * 0.012;
  const q = 0.05 * wobble((u - u0) * 0.5, 2.2, 5);
  ctx.save();
  ctx.translate(cx, cy + (1 - k) * h * 0.5 + bob);
  ctx.rotate((1 - k) * 0.25 + Math.sin((u - u0) * 0.6 + bobSeed) * 0.015);
  ctx.scale(k * (1 + q), k * (1 - q));
  // soft ground shadow
  ctx.fillStyle = 'rgba(11,32,182,0.10)';
  ctx.beginPath(); ctx.ellipse(0, h * 0.5, w * 0.42, h * 0.035, 0, 0, Math.PI * 2); ctx.fill();
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

// ---------------------------------------------------------------- S1 hook (u 0..8): blue, rings, headline
function sceneHook(ctx, u) {
  fill(ctx, C.blue);
  const colW = P ? S.w - 20 : W * 0.5;
  const size = fitSize(ctx, 'WEDDING', 900, DISPLAY, colW, 260, -0.02);
  const x = S.x + 10;
  const top = P ? 820 : 300;
  const rcx = P ? W * 0.5 : W * 0.8, rcy = P ? 470 : H * 0.47, rr = P ? 185 : 215;
  rings(ctx, rcx, rcy, rr, u, C.white, P ? 16 : 18);
  riseWord(ctx, 'YOUR', x, top, size * 0.55, 900, C.white, u, 0.85);
  riseWord(ctx, 'WEDDING', x, top + size * 0.95, size, 900, C.white, u, 1.35);
  riseWord(ctx, 'PREP,', x, top + size * 1.9, size, 900, C.white, u, 2.35);
  const ks = springU(u, 3.8, SPRING.bouncy);
  const ps = P ? 70 : 62;
  const ly = top + size * 1.9 + (P ? 50 : 40);
  const ka = E.outCubic(prog(u, 3.4, 4.0));
  text(ctx, 'now more', x + (1 - ka) * -60, ly + ps * 1.05, font(ps, 400, UI), `rgba(255,255,255,${ka})`);
  const nmW = layout(ctx, 'now more ', font(ps, 400, UI)).width;
  if (P) pill(ctx, 'wellness-focused', x, ly + ps * 1.45, ps, C.white, C.blue, ks);
  else pill(ctx, 'wellness-focused', x + nmW + 10, ly + ps * 1.05 - ps * 1.07, ps, C.white, C.blue, ks);
}

// ---------------------------------------------------------------- S2 options (u 8..14): water, REVIV
function sceneOptions(ctx, u, IMG) {
  const rcx = P ? W * 0.5 : W * 0.8, rcy = P ? 470 : H * 0.47;
  const open = E.inOutCubic(prog(u, 7.6, 8.8));
  const R = logE(P ? 185 : 215, Math.hypot(W, H), open);
  if (open < 1) { sceneHook(ctx, u); }
  ctx.save();
  if (open < 1) { ctx.beginPath(); ctx.arc(rcx, rcy, R, 0, Math.PI * 2); ctx.clip(); }
  const z = logE(1.35, 1.08, prog(u, 7.6, 14));
  cover(ctx, IMG.water, 0, 0, W, H, { fx: 0.5, fy: 0.4, zoom: z });
  ctx.fillStyle = 'rgba(243,244,251,0.35)'; ctx.fillRect(0, 0, W, H);
  // white text card, slides up from the bottom edge
  const cw = P ? S.w : W * 0.5;
  const pad = P ? 70 : 76;
  const size = fitSize(ctx, 'Plenty of', 900, DISPLAY, cw - pad * 2, 170, -0.02);
  const s2 = fitSize(ctx, 'wellness options', 900, DISPLAY, cw - pad * 2, 120, -0.02);
  const lw = cw - pad * 2, lh = (lw * 15) / 124;
  const ch = pad + size + 30 + s2 + 40 + 60 + 50 + lh + pad;
  const kc = springU(u, 8.6, SPRING.gentle);
  const cx = P ? S.x : S.x + 40;
  const cy = (P ? 1490 - ch : H / 2 - ch / 2) + (1 - kc) * 1100;
  rrect(ctx, cx, cy, cw, ch, 44); ctx.fillStyle = C.white; ctx.fill();
  let y = cy + pad + size * 0.78;
  riseWord(ctx, 'Plenty of', cx + pad, y, size, 900, C.black, u, 9);
  y += 30 + s2;
  riseWord(ctx, 'wellness options', cx + pad, y, s2, 900, C.blue, u, 9.4);
  y += 40 + 50;
  text(ctx, 'for your wedding prep, at', cx + pad, y, font(P ? 52 : 46, 400, UI), `rgba(10,10,10,${E.outCubic(prog(u, 9.8, 10.4))})`);
  const kl = springU(u, 10.5, SPRING.bouncy);
  logo(ctx, IMG.logoBlue, cx + pad + lw / 2, cy + ch - pad - lh / 2, lw, kl);
  ctx.restore();
}

// ---------------------------------------------------------------- S3 not just (u 14..20): black
function sceneNotJust(ctx, u, IMG) {
  const k = E.inOutCubic(prog(u, 13.5, 14.15));
  if (k < 1) sceneOptions(ctx, u, IMG);
  const y0 = (1 - k) * H;
  ctx.save(); ctx.translate(0, y0);
  ctx.fillStyle = C.black; ctx.fillRect(0, 0, W, H);
  if (!P) rings(ctx, W * 0.78, H * 0.5, 230, (u - 14.2) * 0.8, 'rgba(11,32,182,0.9)', 14);
  else rings(ctx, W * 0.5, 470, 150, (u - 14.2) * 0.8, 'rgba(11,32,182,0.9)', 12);
  const x = S.x + 10;
  const top = P ? 840 : 330;
  const lift = E.inOutCubic(prog(u, 18, 18.8)) * (P ? 120 : 90);
  ctx.translate(0, -lift);
  riseWord(ctx, 'Not just', x, top, P ? 180 : 150, 900, C.white, u, 14.3);
  const ps = P ? 96 : 92;
  const py = top + 60;
  pill(ctx, 'GLUTATHIONE', x, py, ps, C.white, C.black, springU(u, 15, SPRING.bouncy));
  pill(ctx, 'VITAMIN C', x, py + ps * 1.75, ps, C.blue, C.white, springU(u, 16, SPRING.bouncy));
  const km = E.outCubic(prog(u, 18, 18.7));
  const my = py + ps * 3.4 + (P ? 120 : 100);
  const ts = P ? 64 : 56;
  if (km > 0) {
    text(ctx, 'REVIV also has different', x, my + (1 - km) * 40, font(ts, 400, UI), `rgba(255,255,255,${km})`);
    text(ctx, 'types of IV therapies.', x, my + ts * 1.3 + (1 - km) * 40, font(ts, 900, DISPLAY), `rgba(255,255,255,${km})`);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- S4/S5 benefits (u 20..32): white
function headSwap(ctx, x, base, u, size) {
  // HYDRATION -> ENERGY slot swap on the pan
  const outK = prog(u, 25.6, 26.2);
  if (u < 26.2) riseWord(ctx, 'HYDRATION', x, base, size, 900, C.blue, u, 20.4, { exitU: 25.6 });
  if (u >= 25.9) riseWord(ctx, 'ENERGY', x, base, size, 900, C.blue, u, 26.1);
  const sub = u < 26 ? 'support' : 'levels support';
  const ks = u < 26 ? E.outCubic(prog(u, 21, 21.6)) * (1 - outK) : E.outCubic(prog(u, 26.6, 27.2));
  text(ctx, sub, x, base + size * 0.7 + (1 - ks) * 30, font(size * 0.42, 400, UI), `rgba(10,10,10,${ks})`);
  const cap = u < 26 ? 'IV therapy  ·  Hydromax' : 'IV therapies  ·  Megaboost  ·  Miniboost';
  const kc = u < 26 ? E.outCubic(prog(u, 22, 22.6)) * (1 - outK) : E.outCubic(prog(u, 27.6, 28.2));
  ctx.save(); ctx.globalAlpha = kc;
  const cs = P ? 40 : 34;
  const cw = layout(ctx, cap, font(cs, 400, UI)).width;
  rrect(ctx, x, base + size * 0.95, cw + cs * 1.2, cs * 1.9, cs); ctx.strokeStyle = C.blue; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, cap, x + cs * 0.6, base + size * 0.95 + cs * 1.27, font(cs, 400, UI), C.blue);
  ctx.restore();
}

function sceneBenefits(ctx, u, IMG) {
  // whip: black slides out left as white slides in from the right (both on screen)
  const wk = E.inOutCubic(prog(u, 19.6, 20.25));
  if (wk < 1) { ctx.save(); ctx.translate(-wk * W, 0); sceneNotJust(ctx, u, IMG); ctx.restore(); }
  ctx.save(); ctx.translate((1 - wk) * W, 0);
  ctx.fillStyle = C.white; ctx.fillRect(0, 0, W, H);
  // big soft blue disc behind the products (ring motif, filled)
  const dk = springU(u, 19.4, SPRING.gentle);
  const dcx = P ? W * 0.5 : W * 0.74, dcy = P ? 640 : H * 0.5, dr = (P ? 400 : 390) * dk;
  ctx.fillStyle = C.mist; ctx.beginPath(); ctx.arc(dcx, dcy, dr, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.blue; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(dcx, dcy, dr * 1.08, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * E.outCubic(prog(u, 19.6, 21.4))); ctx.stroke();
  // products pan: Hydromax out left, Megaboost + Miniboost in from right
  const pan = E.inOutCubic(prog(u, 25.6, 26.4));
  const bh = P ? 700 : 620;
  ctx.save(); ctx.translate(-pan * W * 0.9, 0);
  bag(ctx, IMG.hydromax, dcx, dcy, bh, u, 19.8, 0);
  ctx.restore();
  if (u > 25.5) {
    ctx.save(); ctx.translate((1 - pan) * W * 0.9, 0);
    bag(ctx, IMG.megaboost, dcx - (P ? 170 : 175), dcy, bh, u, 26.3, 1.3);
    bag(ctx, IMG.miniboost, dcx + (P ? 175 : 180), dcy + bh * 0.05, bh * 0.86, u, 26.8, 2.1);
    ctx.restore();
  }
  const size = fitSize(ctx, 'HYDRATION', 900, DISPLAY, P ? S.w - 20 : W * 0.74 - 540 - S.x, 200, -0.02);
  const x = S.x + 10, base = P ? 1240 : H * 0.5 + 10;
  headSwap(ctx, x, base, u, size);
  ctx.restore();
}

// ---------------------------------------------------------------- S6 end card (u 32..)
function sceneEnd(ctx, u, IMG) {
  const dcx = P ? W * 0.5 : W * 0.74, dcy = P ? 640 : H * 0.5;
  const ok = E.inOutCubic(prog(u, 31.4, 32.1));
  if (ok < 1) sceneBenefits(ctx, u, IMG);
  ctx.save();
  if (ok < 1) { ctx.beginPath(); ctx.arc(dcx, dcy, logE(60, Math.hypot(W, H) * 1.1, ok), 0, Math.PI * 2); ctx.clip(); }
  fill(ctx, C.blue);
  const cy = P ? H * 0.46 : H * 0.45;
  const rr = P ? 120 : 110;
  rings(ctx, W / 2, cy - (P ? 260 : 230), rr * 0.7, (u - 31.6) * 1.3, C.white, 11);
  const lw = P ? S.w * 0.86 : W * 0.46;
  logo(ctx, IMG.logoWhite, W / 2, cy, lw, springU(u, 31.9, SPRING.bouncy));
  const kt = E.outCubic(prog(u, 32.6, 33.2));
  text(ctx, 'FEEL MORE YOU', W / 2, cy + (P ? 140 : 130) + (1 - kt) * 30, font(P ? 64 : 54, 900, DISPLAY), `rgba(255,255,255,${kt})`, 'center', 12);
  const kb = springU(u, 33.2, SPRING.bouncy);
  pill(ctx, 'Book your IV therapy', W / 2, cy + (P ? 240 : 205), P ? 54 : 46, C.white, C.blue, kb, { align: 'center', weight: 900 });
  ctx.restore();
}

M.film({
  fonts: [font(100, 900, DISPLAY), font(40, 400, UI)],
  images: {
    water: 'assets/cut/water.png',
    hydromax: 'assets/cut/hydromax_a.png', megaboost: 'assets/cut/megaboost_a.png', miniboost: 'assets/cut/miniboost_a.png',
    logoWhite: 'assets/logo/logo_white.svg', logoBlue: 'assets/logo/logo_blue.svg',
  },
  hits: HITS,
  draw(ctx, u, t, IMG) {
    if (u < 7.6) sceneHook(ctx, u);
    else if (u < 13.5) sceneOptions(ctx, u, IMG);
    else if (u < 19.6) sceneNotJust(ctx, u, IMG);
    else if (u < 31.4) sceneBenefits(ctx, u, IMG);
    else sceneEnd(ctx, u, IMG);
  },
});
