// Draws a clip at time t on a 720×720 design grid, and records clips to video.
const C = {
  bg: '#f4f2ec', surface: '#fcfbf8', surface2: '#f0ede5', line: '#e2ddd1', lineStrong: '#cfc8b8',
  ink: '#1b1a17', ink2: '#57534a', ink3: '#8a8478', accent: '#1f6b48', accentSoft: '#e2eee6', accentLine: '#b9d4c3',
  attn: '#a85a06', attnSoft: '#f6ead8', attnLine: '#e8c99a',
  chat: '#ece5d8', out: '#d9f2cf', in: '#ffffff', owner: '#fbf1e1',
};
const SANS = "Raleway, 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
const MONO = "'Geist Mono', ui-monospace, monospace";
const W = 720;

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const ease = x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

function rr(ctx, x, y, w, h, r) {
  const rs = typeof r === 'number' ? [r, r, r, r] : r;
  ctx.beginPath();
  ctx.moveTo(x + rs[0], y);
  ctx.lineTo(x + w - rs[1], y); ctx.quadraticCurveTo(x + w, y, x + w, y + rs[1]);
  ctx.lineTo(x + w, y + h - rs[2]); ctx.quadraticCurveTo(x + w, y + h, x + w - rs[2], y + h);
  ctx.lineTo(x + rs[3], y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - rs[3]);
  ctx.lineTo(x, y + rs[0]); ctx.quadraticCurveTo(x, y, x + rs[0], y);
  ctx.closePath();
}

function wrap(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (measT(ctx, test) > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

function font(ctx, size, weight = 500, fam = SANS) { ctx.font = `${weight} ${size}px ${fam}`; }
// Raleway draws old-style figures on canvas (no lnum there), so digits use Montserrat, its lining-figure cousin.
const NUMFONT = "Montserrat";
function runs(ctx, text) {
  if (!ctx.font.includes("Raleway")) return [[text, ctx.font]];
  const numFont = ctx.font.replace(/Raleway[^]*$/, NUMFONT + ", sans-serif");
  return text.split(/([0-9][0-9,.]*)/).filter(Boolean).map(p => [p, /^[0-9]/.test(p) ? numFont : ctx.font]);
}
function measT(ctx, text) {
  const f = ctx.font; let w = 0;
  for (const [p, rf] of runs(ctx, text)) { ctx.font = rf; w += ctx.measureText(p).width; }
  ctx.font = f; return w;
}
function fillT(ctx, text, x, y) {
  const f = ctx.font, al = ctx.textAlign; const total = measT(ctx, text);
  let cx = al === "right" ? x - total : al === "center" ? x - total / 2 : x;
  ctx.textAlign = "left";
  for (const [p, rf] of runs(ctx, text)) { ctx.font = rf; ctx.fillText(p, cx, y); cx += ctx.measureText(p).width; }
  ctx.font = f; ctx.textAlign = al;
}

// ---- phone ----
const PH = { x: 48, y: 168, w: 318, h: 504, r: 30 };
const HEAD = 58, FOOT = 54;
const BUBBLE_MAX = 228, PAD_X = 11, PAD_Y = 8, LINE = 19, FS = 14;

function bubbleSize(ctx, ev) {
  font(ctx, FS, 500);
  const lines = wrap(ctx, ev.text, BUBBLE_MAX - PAD_X * 2);
  let textW = Math.max(...lines.map(l => measT(ctx, l)));
  if (ev.name) { font(ctx, 11.5, 700); textW = Math.max(textW, measT(ctx, ev.name)); }
  const nameH = ev.name ? 16 : 0;
  const w = Math.min(BUBBLE_MAX, Math.max(textW + PAD_X * 2, 74));
  const h = PAD_Y + nameH + lines.length * LINE + 14 + PAD_Y - 2;
  return { lines, w, h, nameH };
}

function drawPhone(ctx, clip, t) {
  const { x, y, w, h, r } = PH;
  // shadow
  ctx.save();
  ctx.shadowColor = 'rgba(40,32,18,0.28)'; ctx.shadowBlur = 48; ctx.shadowOffsetY = 22;
  rr(ctx, x, y, w, h, r); ctx.fillStyle = C.chat; ctx.fill();
  ctx.restore();
  ctx.save();
  rr(ctx, x, y, w, h, r); ctx.clip();
  ctx.fillStyle = C.chat; ctx.fillRect(x, y, w, h);

  // messages area
  const top = y + HEAD, bottom = y + h - FOOT;
  const typingNow = clip.events.find(e => e.type === 'typing' && t >= e.t && t < e.until);
  const items = [];
  for (const ev of clip.events) {
    if (ev.type === 'msg' && t >= ev.t) items.push({ ev, p: easeOut((t - ev.t) / 0.32), size: bubbleSize(ctx, ev) });
    if (ev.type === 'typing' && t >= ev.t && t < ev.until) items.push({ ev, p: easeOut((t - ev.t) / 0.25), size: { w: 58, h: 34 } });
  }
  const GAP = 8;
  let total = 10;
  items.forEach(it => { total += (it.size.h + GAP) * it.p; });
  const avail = bottom - top - 8;
  const offset = Math.max(0, total - avail);
  let cy = top + 10 - offset;
  for (const it of items) {
    const { ev, p, size } = it;
    const bx = ev.side === 'out' ? x + w - 12 - size.w : x + 12;
    ctx.save();
    ctx.globalAlpha = p;
    const sc = 0.94 + 0.06 * p;
    const ox = ev.side === 'out' ? bx + size.w : bx, oy = cy + size.h;
    ctx.translate(ox, oy + (1 - p) * 8); ctx.scale(sc, sc); ctx.translate(-ox, -oy);
    ctx.shadowColor = 'rgba(0,0,0,0.08)'; ctx.shadowOffsetY = 1; ctx.shadowBlur = 0;
    const corners = ev.side === 'out' ? [10, 2, 10, 10] : [2, 10, 10, 10];
    rr(ctx, bx, cy, size.w, size.h, corners);
    ctx.fillStyle = ev.type === 'typing' ? C.in : ev.side === 'out' ? C.out : ev.owner ? C.owner : C.in;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    if (ev.type === 'typing') {
      for (let i = 0; i < 3; i++) {
        const ph = (t * 3.2 - i * 0.22) % 1;
        const lift = Math.sin(clamp(ph) * Math.PI) * 3;
        ctx.beginPath(); ctx.arc(bx + 18 + i * 11, cy + 17 - lift, 3.4, 0, Math.PI * 2);
        ctx.fillStyle = i === Math.floor((t * 3.2) % 3) ? C.ink2 : C.ink3; ctx.fill();
      }
    } else {
      let ty = cy + PAD_Y + 14;
      if (ev.name) { font(ctx, 11.5, 700); ctx.fillStyle = C.attn; fillT(ctx, ev.name, bx + PAD_X, ty - 1); ty += size.nameH; }
      font(ctx, FS, 500); ctx.fillStyle = C.ink;
      size.lines.forEach((l, i) => fillT(ctx, l, bx + PAD_X, ty + i * LINE));
      font(ctx, 10.5, 500); ctx.fillStyle = C.ink3; ctx.textAlign = 'right';
      fillT(ctx, ev.time + (ev.side === 'out' ? '  ✓✓' : ''), bx + size.w - 9, cy + size.h - 7);
      ctx.textAlign = 'left';
    }
    ctx.restore();
    cy += (size.h + GAP) * p;
  }

  // header
  ctx.fillStyle = C.surface; ctx.fillRect(x, y, w, HEAD);
  ctx.fillStyle = C.line; ctx.fillRect(x, y + HEAD - 1, w, 1);
  ctx.beginPath(); ctx.arc(x + 34, y + HEAD / 2 + 2, 16, 0, Math.PI * 2); ctx.fillStyle = C.accentSoft; ctx.fill();
  font(ctx, 15, 800); ctx.fillStyle = C.accent; ctx.textAlign = 'center'; fillT(ctx, clip.chat.initial, x + 34, y + HEAD / 2 + 7); ctx.textAlign = 'left';
  font(ctx, 14.5, 700); ctx.fillStyle = C.ink; fillT(ctx, clip.chat.name, x + 60, y + 29);
  font(ctx, 11.5, 500); ctx.fillStyle = typingNow ? C.accent : C.ink3;
  fillT(ctx, typingNow ? 'typing…' : (clip.chat.status || 'online'), x + 60, y + 45);

  // input bar
  const fy = y + h - FOOT;
  ctx.fillStyle = C.chat; ctx.fillRect(x, fy, w, FOOT);
  rr(ctx, x + 10, fy + 9, w - 66, 36, 18); ctx.fillStyle = C.surface; ctx.fill();
  font(ctx, 13.5, 500); ctx.fillStyle = C.ink3; fillT(ctx, 'Message', x + 26, fy + 32);
  ctx.beginPath(); ctx.arc(x + w - 30, fy + 27, 18, 0, Math.PI * 2); ctx.fillStyle = C.accent; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  rr(ctx, x + w - 34, fy + 17, 8, 13, 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w - 37, fy + 26); ctx.quadraticCurveTo(x + w - 30, fy + 38, x + w - 23, fy + 26); ctx.moveTo(x + w - 30, fy + 33); ctx.lineTo(x + w - 30, fy + 37); ctx.stroke();
  ctx.restore();
}

// ---- dashboard cards ----
const CX = 392, CW = 280;

function stateAt(card, t) {
  let s = {};
  for (const st of card.states || []) if (t >= st.t) s = { ...s, ...st };
  return s;
}

function drawTag(ctx, x, y, text, tone, p = 1) {
  font(ctx, 12, 700);
  const tw = measT(ctx, text);
  const w = tw + 26, h = 24;
  ctx.save(); ctx.globalAlpha *= p;
  rr(ctx, x, y, w, h, 5);
  ctx.fillStyle = tone === 'attn' ? C.attnSoft : C.accentSoft; ctx.fill();
  ctx.beginPath(); ctx.arc(x + 10, y + h / 2, 3.2, 0, Math.PI * 2); ctx.fillStyle = tone === 'attn' ? C.attn : C.accent; ctx.fill();
  ctx.fillStyle = tone === 'attn' ? C.attn : C.accent; fillT(ctx, text, x + 18, y + 16.5);
  ctx.restore();
  return w;
}

function drawCard(ctx, card, t, y0) {
  if (t < card.t) return 0;
  const p = easeOut((t - card.t) / 0.5);
  const st = stateAt(card, t);
  const rows = card.rowsLater && t >= card.rowsLater.t ? card.rowsLater.rows : card.rows;
  const hasAmount = !!card.amount;
  const h = 18 + 18 + 26 + (hasAmount ? 44 : 0) + 12 + rows.length * 30 + 14 + 24 + (st.button ? 52 : 0) + 18;
  const x = CX + (1 - p) * 24, y = y0;
  ctx.save();
  ctx.globalAlpha = p;
  ctx.shadowColor = 'rgba(40,32,18,0.16)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
  rr(ctx, x, y, CW, h, 14); ctx.fillStyle = C.surface; ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = st.tone === 'attn' ? C.attnLine : C.line; ctx.lineWidth = 1; rr(ctx, x + 0.5, y + 0.5, CW - 1, h - 1, 14); ctx.stroke();

  let cy = y + 30;
  font(ctx, 11, 500, MONO); ctx.fillStyle = C.ink2; fillT(ctx, card.kicker.split('').join(String.fromCharCode(8202)), x + 20, cy);
  cy += 28;
  font(ctx, 19, 700); ctx.fillStyle = C.ink; fillT(ctx, card.title, x + 20, cy);
  if (st.tone === 'attn' && card.icon === 'chat') {
    // pulsing dot for "waiting on you"
    const pulse = (t * 1.2) % 1;
    ctx.beginPath(); ctx.arc(x + CW - 28, cy - 6, 5 + pulse * 9, 0, Math.PI * 2); ctx.fillStyle = `rgba(168,90,6,${0.25 * (1 - pulse)})`; ctx.fill();
    ctx.beginPath(); ctx.arc(x + CW - 28, cy - 6, 5, 0, Math.PI * 2); ctx.fillStyle = C.attn; ctx.fill();
  }
  if (hasAmount) {
    cy += 42;
    let amt = card.amount;
    if (card.amountFrom && t < card.amountAt) amt = card.amountFrom;
    const flash = card.amountAt ? clamp(1 - Math.abs(t - card.amountAt - 0.3) / 0.6) : 0;
    font(ctx, 32, 800); ctx.fillStyle = C.ink; fillT(ctx, amt, x + 20, cy);
    if (flash > 0) { ctx.save(); ctx.globalAlpha *= flash; ctx.fillStyle = C.accent; fillT(ctx, amt, x + 20, cy); ctx.restore(); }
  }
  cy += 14;
  ctx.fillStyle = C.ink; ctx.fillRect(x + 20, cy, CW - 40, 1);
  rows.forEach((r, i) => {
    const ry = cy + 21 + i * 30;
    const isNew = card.rowsLater && t >= card.rowsLater.t && i === rows.length - 1;
    const rp = isNew ? easeOut((t - card.rowsLater.t) / 0.4) : 1;
    ctx.save(); ctx.globalAlpha *= rp;
    font(ctx, 13.5, 500); ctx.fillStyle = C.ink2; fillT(ctx, r[0], x + 20, ry);
    font(ctx, 13.5, 700); ctx.fillStyle = isNew ? C.attn : C.ink; ctx.textAlign = 'right'; fillT(ctx, r[1], x + CW - 20, ry); ctx.textAlign = 'left';
    ctx.restore();
    if (i < rows.length - 1) { ctx.fillStyle = C.line; ctx.fillRect(x + 20, ry + 10, CW - 40, 1); }
  });
  cy += rows.length * 30 + 14;
  if (st.tag) {
    const changeT = (card.states || []).filter(s => s.t <= t).slice(-1)[0]?.t ?? card.t;
    drawTag(ctx, x + 20, cy, st.tag, st.tone, easeOut((t - changeT) / 0.35));
  }
  cy += 24;
  if (st.button) {
    cy += 14;
    const pressed = st.pressed && t >= st.pressed && t < st.pressed + 0.25;
    const primary = st.tone === 'attn';
    rr(ctx, x + 20, cy, CW - 40, 38, 9);
    ctx.fillStyle = primary ? (pressed ? '#174f36' : C.accent) : C.surface; ctx.fill();
    if (!primary) { ctx.strokeStyle = C.lineStrong; ctx.stroke(); }
    font(ctx, 14, 700); ctx.fillStyle = primary ? '#fff' : C.ink; ctx.textAlign = 'center'; fillT(ctx, st.button, x + CW / 2, cy + 24); ctx.textAlign = 'left';
    // a tap
    const tapT = (card.states.find(s => s.pressed) || {}).pressed;
    if (tapT && t > tapT - 0.6 && t < tapT + 0.5) {
      const tp = clamp((t - (tapT - 0.6)) / 0.6);
      ctx.beginPath(); ctx.arc(x + CW / 2 + 30, cy + 22, 14 + (t > tapT ? (t - tapT) * 30 : 0), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(27,26,23,${t > tapT ? 0.18 * (1 - (t - tapT) / 0.5) : 0.18 * tp})`; ctx.fill();
    }
  }
  ctx.restore();
  return h + 16;
}

function drawFrame(ctx, clip, t) {
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, W);
  // caption
  const cp = easeOut(t / 0.6);
  ctx.save(); ctx.globalAlpha = cp;
  font(ctx, 12.5, 500, MONO); ctx.fillStyle = C.accent; fillT(ctx, clip.label.split('').join(String.fromCharCode(8202)), 48, 62);
  font(ctx, 30, 750); ctx.fillStyle = C.ink;
  const lines = wrap(ctx, clip.headline, 600);
  lines.forEach((l, i) => fillT(ctx, l, 48, 102 + i * 35));
  ctx.restore();

  drawPhone(ctx, clip, t);
  let cy = PH.y + 24;
  for (const card of clip.cards) cy += drawCard(ctx, card, t, cy);

  // wordmark
  font(ctx, 17, 800); ctx.fillStyle = C.ink; ctx.textAlign = 'right';
  fillT(ctx, 'Delivagh', W - 48 - measT(ctx, '.'), PH.y + PH.h - 4);
  ctx.fillStyle = C.accent; fillT(ctx, '.', W - 48, PH.y + PH.h - 4); ctx.textAlign = 'left';

  // loop fades
  const fin = clamp(1 - t / 0.35), fout = clamp((t - (clip.duration - 0.45)) / 0.45);
  const f = Math.max(fin, fout);
  if (f > 0) { ctx.fillStyle = `rgba(244,242,236,${f})`; ctx.fillRect(0, 0, W, W); }
}

// ---- runtime ----
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
let SIZE = 720;
function setSize(px) { SIZE = px; canvas.width = px; canvas.height = px; }
function paint(clip, t) { ctx.setTransform(SIZE / W, 0, 0, SIZE / W, 0, 0); drawFrame(ctx, clip, t); }
const log = m => { document.getElementById('log').textContent += m + '\n'; };

window.preview = (i, t) => { paint(CLIPS[i], t); };

window.record = async (i, { size = 720, bitrate = 900000, mime } = {}) => {
  const clip = CLIPS[i];
  setSize(size);
  await FONTS;
  const type = mime || ['video/mp4;codecs=avc1.42E01F', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9'].find(m => MediaRecorder.isTypeSupported(m));
  paint(clip, 0);
  const stream = canvas.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: bitrate });
  const chunks = [];
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  const done = new Promise(r => { rec.onstop = r; });
  rec.start(500);
  const start = performance.now();
  await new Promise(resolve => {
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      paint(clip, Math.min(t, clip.duration));
      if (t >= clip.duration + 0.05) return resolve();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop();
  await done;
  const blob = new Blob(chunks, { type });
  const ext = type.startsWith('video/mp4') ? 'mp4' : 'webm';
  const name = `${clip.id}-${size}.${ext}`;
  const r = await fetch('/save?name=' + name, { method: 'POST', body: blob }).then(r => r.json());
  // poster
  paint(clip, clip.poster);
  const pblob = await new Promise(res => canvas.toBlob(res, 'image/webp', 0.86));
  const pr = await fetch('/save?name=' + `${clip.id}-${size}.webp`, { method: 'POST', body: pblob }).then(r => r.json());
  log(`${name}: ${type}, ${(r.bytes / 1024).toFixed(0)} KB; poster ${(pr.bytes / 1024).toFixed(0)} KB`);
  return { type, bytes: r.bytes, poster: pr.bytes };
};

const FONTS = Promise.all([500, 700, 750, 800].flatMap(w => [document.fonts.load(w + " 20px Raleway"), document.fonts.load(w + " 20px Montserrat")]).concat(document.fonts.load("500 12px 'Geist Mono'")));
window.fontsReady = FONTS;
setSize(720);
FONTS.then(() => paint(CLIPS[0], 12.5));

// Frame-exact encode (no real-time recording): H.264 MP4 plus a WebP poster.
window.encode = async (i, { size = 960, bitrate = 1000000, fps = 30 } = {}) => {
  const clip = CLIPS[i];
  await FONTS;
  setSize(size);
  const frames = Math.round(clip.duration * fps);
  const blob = await encodeCanvas({ canvas, frames, fps, bitrate, paintFrame: t => paint(clip, t) });
  const name = `${clip.id}-${size}.mp4`;
  const r = await fetch('/save?name=' + name, { method: 'POST', body: blob }).then(r => r.json());
  paint(clip, clip.poster);
  const pblob = await new Promise(res => canvas.toBlob(res, 'image/webp', 0.86));
  const pr = await fetch('/save?name=' + `${clip.id}-${size}.webp`, { method: 'POST', body: pblob }).then(r => r.json());
  const msg = `${name}: ${(r.bytes / 1024).toFixed(0)} KB, ${frames} frames; poster ${(pr.bytes / 1024).toFixed(0)} KB`;
  log(msg);
  return msg;
};
