// What a hand is doing, from its 21 points. No camera or page code here, so it can be tested on its own.
export const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];
export const TIPS = [4, 8, 12, 16, 20];
const sub = (a, b) => [a.x - b.x, a.y - b.y, a.z - b.z], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const gap = (a, b) => Math.hypot(...sub(a, b));
const angle = (a, b, c) => { const u = sub(a, b), v = sub(c, b); return Math.acos(Math.min(1, Math.max(-1, dot(u, v) / (Math.hypot(...u) * Math.hypot(...v) || 1)))) * 180 / Math.PI; };

// p: 21 points in meters (world landmarks), so the result does not depend on how far the hand is
export function fingers(p) {
  const palm = gap(p[0], p[9]) || 1, up = [0, 0, 0, 0, 0];
  for (let f = 1; f < 5; f++) { const m = 1 + 4 * f; up[f] = angle(p[m], p[m + 1], p[m + 2]) > 140 && angle(p[0], p[m], p[m + 1]) > 115 && gap(p[0], p[m + 3]) > gap(p[0], p[m + 1]) ? 1 : 0; }
  up[0] = angle(p[1], p[2], p[3]) > 140 && angle(p[2], p[3], p[4]) > 140 && gap(p[4], p[17]) > palm * .95 && gap(p[4], p[5]) > palm * .42 ? 1 : 0;
  return up;
}
export const pinch = p => gap(p[4], p[8]) / (gap(p[0], p[9]) || 1) < .28;

// q: the same points on the picture, used only to tell up from down
export function gesture(p, q) {
  const f = fingers(p), n = f.reduce((a, b) => a + b, 0), key = f.join('');
  if (pinch(p) && f[2] + f[3] + f[4] >= 2) return 'OK';
  if (n === 5) return 'Open hand';
  if (n === 0) return 'Fist';
  if (key === '10000') return q[4].y < q[2].y - Math.abs(q[4].x - q[2].x) * .4 ? 'Thumbs up' : q[4].y > q[2].y + Math.abs(q[4].x - q[2].x) * .4 ? 'Thumbs down' : 'Thumb out';
  if (key === '01000' || key === '11000') return 'Pointing';
  if (key === '01100' || key === '11100') return 'Victory';
  if (key === '11001' || key === '01001') return key[0] === '1' ? 'Love you' : 'Horns';
  if (key === '10001') return 'Call me';
  return ['', 'One finger', 'Two fingers', 'Three fingers', 'Four fingers'][n];
}
export function rps(g) { return { Fist: 'Rock', 'Thumbs up': 'Rock', 'Open hand': 'Paper', 'Four fingers': 'Paper', Victory: 'Scissors', 'Two fingers': 'Scissors' }[g] ?? null; }
export function winner(you, me) { return you === me ? 'draw' : (you === 'Rock' && me === 'Scissors') || (you === 'Paper' && me === 'Rock') || (you === 'Scissors' && me === 'Paper') ? 'you' : 'me'; }

// Numbers for the scan card. Ratios only: a camera cannot give true centimeters.
export function report(p) {
  const palm = gap(p[0], p[9]) || 1, len = [1, 2, 3, 4].map(f => gap(p[1 + 4 * f], p[2 + 4 * f]) + gap(p[2 + 4 * f], p[3 + 4 * f]) + gap(p[3 + 4 * f], p[4 + 4 * f]));
  const spread = [[8, 12], [12, 16], [16, 20]].map(([a, b]) => angle(p[a], p[0], p[b])).reduce((x, y) => x + y, 0);
  return { lengths: len.map(l => l / Math.max(...len)), spread: Math.round(spread), ringIndex: len[2] / len[0], palm };
}
// Is the hand inside the guide? box and guide are {x, y, w, h} in 0..1
export function aligned(q, g) {
  const xs = q.map(a => a.x), ys = q.map(a => a.y), x = Math.min(...xs), y = Math.min(...ys), X = Math.max(...xs), Y = Math.max(...ys);
  const size = (Y - y) / g.h, cx = (x + X) / 2, cy = (y + Y) / 2;
  if (size < .55) return 'Move closer'; if (size > 1.25) return 'Move back a little';
  if (Math.abs(cx - g.x - g.w / 2) > g.w * .35 || Math.abs(cy - g.y - g.h / 2) > g.h * .3) return 'Centre your hand';
  return 'ok';
}
