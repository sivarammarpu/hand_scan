import { BONES, TIPS, fingers, gesture, pinch, report, aligned, rps, winner } from './hand.js';
import { OPEN } from './open.js';
const CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0', $ = id => document.getElementById(id);
const video = $('video'), over = $('over'), ink = $('ink'), stage = $('stage'), X = over.getContext('2d'), I = ink.getContext('2d');
let tracker, on = false, mode = 'scan', hands = [], last = -1, hold = 0, scanned = false, pen = null, colour = '#ffd23f', fist = 0, round = null, score = [0, 0], prev = performance.now(), photo = null;

// ---------- model
async function load() {
  if (tracker) return;
  $('note').textContent = 'Getting the hand model, about 12 MB. This happens once.';
  const { FilesetResolver, HandLandmarker } = await import(`${CDN}/vision_bundle.mjs`), files = await FilesetResolver.forVisionTasks(`${CDN}/wasm`);
  const make = delegate => HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: new URL('models/hand_landmarker.task', location.href).href, delegate }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: .6, minTrackingConfidence: .6 });
  tracker = await make('GPU').catch(() => make('CPU'));
}
function read(r) {
  return (r.landmarks ?? []).map((q, i) => { const p = r.worldLandmarks[i], f = fingers(p); return { q, p, f, n: f.reduce((a, b) => a + b, 0), g: gesture(p, q), side: r.handedness?.[i]?.[0]?.categoryName }; });
}

// ---------- drawing. Points are 0..1 of the source picture, which is cropped to fill the stage
let W = 0, H = 0, sw = 4, sh = 3;
const flip = () => !photo, at = q => { const k = Math.max(W / sw, H / sh), x = (W - sw * k) / 2 + q.x * sw * k; return [flip() ? W - x : x, (H - sh * k) / 2 + q.y * sh * k]; };
const seen = q => { const [x, y] = at(q); return { x: x / W, y: y / H }; };
function size() {
  const b = stage.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); if (b.width === W && b.height === H) return;
  const old = ink.width ? Object.assign(document.createElement('canvas'), { width: ink.width, height: ink.height }) : null; old?.getContext('2d').drawImage(ink, 0, 0);
  W = b.width; H = b.height; for (const c of [over, ink]) { c.width = W * d; c.height = H * d; c.getContext('2d').setTransform(d, 0, 0, d, 0, 0); } if (old) I.drawImage(old, 0, 0, W, H);
}
const guide = () => { const h = .84, w = h * H / W * .72; return { x: .5 - w / 2, y: .07, w, h }; };
function silhouette(c, pts, t) { // a hand outline made from thick strokes over the bones
  const o = document.createElement('canvas'); o.width = c.canvas.width; o.height = c.canvas.height; const k = o.getContext('2d'); k.setTransform(c.getTransform()); k.lineCap = k.lineJoin = 'round';
  const pass = (w, op) => { k.globalCompositeOperation = op; k.lineWidth = w; k.strokeStyle = k.fillStyle = '#fff'; for (const [a, b] of BONES) { k.beginPath(); k.moveTo(...pts[a]); k.lineTo(...pts[b]); k.stroke(); } k.beginPath(); [0, 1, 5, 9, 13, 17].forEach((i, n) => k[n ? 'lineTo' : 'moveTo'](...pts[i])); k.closePath(); k.fill(); k.stroke(); };
  pass(t, 'source-over'); pass(t - 5, 'destination-out'); return o;
}
let outline = null, key = '';
function drawGuide(ok) {
  const g = guide(), k = `${W}x${H}`; if (k !== key) { key = k; outline = silhouette(X, OPEN.map(([x, y]) => [(g.x + x * g.w) * W, (g.y + y * g.h) * H]), g.h * H * .115); }
  X.globalAlpha = ok ? 1 : .55; X.save(); X.setTransform(1, 0, 0, 1, 0, 0); X.drawImage(outline, 0, 0); X.restore(); X.globalAlpha = 1;
  if (hold > 0 && hold < 1) { const y = (g.y + g.h * (1 - hold)) * H; X.fillStyle = '#ff6b4a'; X.fillRect(g.x * W - 20, y - 3, g.w * W + 40, 6); const f = X.createLinearGradient(0, y, 0, y + 90); f.addColorStop(0, '#ff6b4a66'); f.addColorStop(1, '#ff6b4a00'); X.fillStyle = f; X.fillRect(g.x * W - 20, y, g.w * W + 40, 90); }
}
function drawHand(h) {
  X.lineCap = 'round'; X.lineWidth = 5; X.strokeStyle = '#fff6ee'; for (const [a, b] of BONES) { X.beginPath(); X.moveTo(...at(h.q[a])); X.lineTo(...at(h.q[b])); X.stroke(); }
  h.q.forEach((q, i) => { const t = TIPS.indexOf(i), up = t >= 0 && h.f[t]; X.beginPath(); X.arc(...at(q), t >= 0 ? (up ? 11 : 7) : 5, 0, 7); X.fillStyle = up ? '#ffd23f' : t >= 0 ? '#ff6b4a' : '#fff6ee'; X.fill(); });
}

// ---------- scan
function scan(dt) {
  if (scanned) return; const h = hands[0], a = h ? aligned(h.q.map(seen), guide()) : null, ok = h && a === 'ok' && h.n >= 4;
  hold = Math.max(0, Math.min(1, hold + (ok ? dt / 2000 : -dt / 500))); say(!h ? 'Show one open hand' : a !== 'ok' ? a : h.n < 4 ? 'Open your fingers' : 'Hold still'); drawGuide(ok);
  if (hold >= 1) finish(h);
}
function finish(h) {
  scanned = true; hold = 0; say('Scan done'); const r = report(h.p), c = $('print'), k = c.getContext('2d'), xs = h.q.map(a => seen(a).x * W), ys = h.q.map(a => seen(a).y * H), x = Math.min(...xs), y = Math.min(...ys), s = Math.min(640 / (Math.max(...xs) - x), 780 / (Math.max(...ys) - y));
  const pts = h.q.map((_, i) => [450 + (xs[i] - (x + Math.max(...xs)) / 2) * s, 560 + (ys[i] - (y + Math.max(...ys)) / 2) * s]);
  k.setTransform(1, 0, 0, 1, 0, 0); k.fillStyle = '#fff6ee'; k.fillRect(0, 0, 900, 1200); k.lineCap = k.lineJoin = 'round';
  for (let i = 9; i > 0; i--) { k.strokeStyle = k.fillStyle = i % 2 ? '#ff6b4a' : '#fff6ee'; k.lineWidth = i * 12; for (const [a, b] of BONES) { k.beginPath(); k.moveTo(...pts[a]); k.lineTo(...pts[b]); k.stroke(); } }
  k.fillStyle = '#17102b'; pts.forEach((p, i) => { k.beginPath(); k.arc(...p, TIPS.includes(i) ? 15 : 8, 0, 7); k.fill(); });
  k.font = '700 58px Unbounded'; k.fillText('Hand Scan', 60, 1090); k.font = '500 32px Onest'; k.fillText(`${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`, 60, 1140); k.textAlign = 'right'; k.fillText('hand-scan', 840, 1140); k.textAlign = 'left';
  const names = ['First', 'Middle', 'Ring', 'Little'], long = names[r.lengths.indexOf(Math.max(...r.lengths))], d = r.ringIndex;
  $('facts').innerHTML = [['Longest finger', long], ['Ring or first finger longer', Math.abs(d - 1) < .03 ? 'About the same' : d > 1 ? 'Ring' : 'First'], ['Finger spread', `${r.spread}°`]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('card').hidden = false; $('card').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
$('again').onclick = () => { scanned = false; $('card').hidden = true; };

// ---------- air draw
for (const c of ['#ffd23f', '#ff6b4a', '#5ee0a0', '#6db3ff', '#fff6ee']) { const b = document.createElement('button'); b.style.setProperty('--c', c); b.setAttribute('aria-label', { '#ffd23f': 'Yellow', '#ff6b4a': 'Orange', '#5ee0a0': 'Green', '#6db3ff': 'Blue', '#fff6ee': 'White' }[c]); b.setAttribute('aria-pressed', c === colour); b.onclick = () => { colour = c; for (const o of $('pens').children) o.setAttribute('aria-pressed', o === b); }; $('pens').append(b); }
function draw(dt) {
  const h = hands[0]; if (!h) { pen = null; return say('Show one hand'); }
  const a = at(h.q[4]), b = at(h.q[8]), p = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], down = pinch(h.p) && h.g !== 'Fist'; fist = h.g === 'Fist' ? fist + dt : 0; if (fist > 1000) { wipe(); fist = 0; }
  X.beginPath(); X.arc(...p, down ? 8 : 16, 0, 7); X.strokeStyle = colour; X.lineWidth = 4; X.stroke(); if (down) { X.fillStyle = colour; X.fill(); }
  if (down) { const s = pen ? [pen[0] + (p[0] - pen[0]) * .55, pen[1] + (p[1] - pen[1]) * .55] : p; if (pen) { I.strokeStyle = colour; I.lineWidth = 9; I.lineCap = 'round'; I.beginPath(); I.moveTo(...pen); I.lineTo(...s); I.stroke(); } pen = s; } else pen = null;
  say(down ? 'Drawing' : fist ? 'Hold to clear' : 'Pinch to draw');
}
const wipe = () => { I.save(); I.setTransform(1, 0, 0, 1, 0, 0); I.clearRect(0, 0, ink.width, ink.height); I.restore(); };
$('wipe').onclick = wipe;
const save = (c, name) => c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
$('save').onclick = () => save($('print'), 'hand-scan.png');
$('keep').onclick = () => { const c = Object.assign(document.createElement('canvas'), { width: ink.width, height: ink.height }), k = c.getContext('2d'); k.fillStyle = '#17102b'; k.fillRect(0, 0, c.width, c.height); k.drawImage(ink, 0, 0); save(c, 'air-drawing.png'); };

// ---------- rock paper scissors
$('round').onclick = () => { if (!on) return $('go').click(); if (score[0] === 5 || score[1] === 5) score = [0, 0]; tell(); round = { t: 0, votes: {} }; $('you').textContent = $('me').textContent = ''; $('round').disabled = true; };
$('zero').onclick = () => { score = [0, 0]; tell(); $('you').textContent = $('me').textContent = $('count').textContent = ''; };
const tell = () => { $('sy').textContent = score[0]; $('sm').textContent = score[1]; };
function play(dt) {
  const mine = rps(hands[0]?.g); if (!round) return say(mine ? `That is ${mine.toLowerCase()}. Press Play a round` : 'Show rock, paper or scissors');
  round.t += dt; const left = 3 - Math.floor(round.t / 800); if (left > 0) { $('count').textContent = left; return say('Get ready'); }
  $('count').textContent = 'Go'; if (mine) round.votes[mine] = (round.votes[mine] ?? 0) + 1; if (round.t < 3300) return say('Show your hand');
  const [you] = Object.entries(round.votes).sort((a, b) => b[1] - a[1])[0] ?? [], me = ['Rock', 'Paper', 'Scissors'][crypto.getRandomValues(new Uint32Array(1))[0] % 3]; round = null; $('round').disabled = false; $('count').textContent = '';
  if (!you) { $('you').textContent = 'Not seen'; $('me').textContent = ''; return; }
  $('you').textContent = you; $('me').textContent = me; const w = winner(you, me); if (w === 'you') score[0]++; if (w === 'me') score[1]++; tell(); $('count').textContent = w === 'draw' ? 'Draw' : w === 'you' ? 'You win' : 'I win'; if (score.includes(5)) $('count').textContent = score[0] === 5 ? 'Match won' : 'Match lost';
}

// ---------- the hand on the start screen, with fingers that move a little
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
function idle(now) {
  if (on || photo) return; size(); X.clearRect(0, 0, W, H); const tall = H > W, h = tall ? H * .37 : H * .8, w = h * .74, x = tall ? W / 2 - w / 2 : W * .74 - w / 2, y = tall ? H * .06 : H * .1;
  const pts = OPEN.map(([a, b], i) => { const f = Math.floor((i - 1) / 4), j = (i - 1) % 4, bend = calm || !i ? 0 : (Math.sin(now / 900 + f * .8) + 1) * .035 * j; return [x + (a + (f ? 0 : bend * .5)) * w, y + (b + bend) * h]; });
  X.lineCap = X.lineJoin = 'round'; for (let i = 7; i > 0; i--) { X.strokeStyle = X.fillStyle = i % 2 ? '#ff6b4a' : '#0f0a1e'; X.lineWidth = i * h * .0185; for (const [a, b] of BONES) { X.beginPath(); X.moveTo(...pts[a]); X.lineTo(...pts[b]); X.stroke(); } }
  X.fillStyle = '#ffd23f'; for (const t of TIPS) { X.beginPath(); X.arc(...pts[t], h * .02, 0, 7); X.fill(); }
  requestAnimationFrame(idle);
}
requestAnimationFrame(idle);

// ---------- loop
let said = ''; function say(t) { if (t !== said) { said = t; $('say').textContent = t; } $('say').hidden = !t || mode === 'play' && !!$('you').textContent; }
function show() {
  const n = hands.reduce((s, h) => s + h.n, 0); $('count5').textContent = n; const g = hands.length ? hands.map(h => h.g).join(' and ') : 'No hand'; if ($('gest').textContent !== g) $('gest').textContent = g;
}
function tick(now) {
  if (!on) return; const dt = Math.min(now - prev, 100); prev = now; size();
  if (video.readyState >= 2 && video.currentTime !== last) { last = video.currentTime; sw = video.videoWidth; sh = video.videoHeight; hands = read(tracker.detectForVideo(video, now)); }
  X.clearRect(0, 0, W, H); for (const h of hands) drawHand(h); ({ scan, draw, play })[mode](dt); show(); requestAnimationFrame(tick);
}
async function begin() {
  $('go').disabled = true;
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false }); await load();
    photo = null; video.srcObject = s; await video.play(); on = true; prev = performance.now(); $('start').hidden = true; $('stop').hidden = false; requestAnimationFrame(tick);
  } catch (e) { $('note').textContent = { NotAllowedError: 'The camera is blocked. Allow it in the address bar, then try again.', NotFoundError: 'No camera was found. You can use a photo.', NotReadableError: 'Another app is using the camera. Close it and try again.' }[e.name] ?? 'This could not start. Check your connection and try again.'; console.warn(e); }
  $('go').disabled = false;
}
function end() { on = false; video.srcObject?.getTracks().forEach(t => t.stop()); video.srcObject = null; hands = []; show(); X.clearRect(0, 0, W, H); photo = null; $('say').hidden = true; $('start').hidden = false; $('stop').textContent = 'Stop the camera'; requestAnimationFrame(idle); $('stop').hidden = true; $('note').textContent = 'The camera picture stays on this device.'; }
$('go').onclick = begin; $('stop').onclick = end; $('pick').onclick = () => $('file').click();
$('file').onchange = async () => {
  const f = $('file').files[0]; $('file').value = ''; if (!f) return;
  try { const b = await createImageBitmap(f); await load(); const c = Object.assign(document.createElement('canvas'), { width: b.width, height: b.height }); c.getContext('2d').drawImage(b, 0, 0); let r; for (let i = 0; i < 4; i++) r = tracker.detectForVideo(c, performance.now() + i * 34); hands = read(r); photo = b; sw = b.width; sh = b.height; size(); X.clearRect(0, 0, W, H); const k = Math.max(W / sw, H / sh); X.drawImage(b, (W - sw * k) / 2, (H - sh * k) / 2, sw * k, sh * k); hands.forEach(drawHand); show(); $('start').hidden = true; $('stop').hidden = false; say(hands.length ? `${hands.length} hand${hands.length > 1 ? 's' : ''} found` : 'No hand found in this photo'); if (hands.length && mode === 'scan') finish(hands[0]); $('stop').textContent = 'Close the photo'; } catch (e) { $('note').textContent = 'This photo could not be read.'; console.warn(e); }
};
document.querySelectorAll('[data-mode]').forEach(b => { b.onclick = () => { mode = b.dataset.mode; document.querySelectorAll('[data-mode]').forEach(o => o.setAttribute('aria-selected', o === b)); for (const m of ['scan', 'draw', 'play']) $(`panel-${m}`).hidden = m !== mode; $('duel').hidden = mode !== 'play'; ink.hidden = mode !== 'draw'; hold = 0; pen = null; said = ''; if (!on) $('say').hidden = true; }; });
addEventListener('resize', () => { size(); key = ''; });
ink.hidden = true;
if (window.parent !== window) { const tell = (type, extra) => window.parent.postMessage({ isStreamlitMessage: true, type, ...extra }, '*'); tell('streamlit:componentReady', { apiVersion: 1 }); tell('streamlit:setFrameHeight', { height: 900 }); }
window.__hands = () => hands;
