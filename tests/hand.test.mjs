import test from 'node:test';
import assert from 'node:assert/strict';
import { fingers, gesture, aligned, rps, winner, report } from '../web/hand.js';
import { OPEN } from '../web/open.js';

const open = OPEN.map(([x, y]) => ({ x: x * .1, y: y * .13, z: 0 })), flat = OPEN.map(([x, y]) => ({ x, y, z: 0 }));
const fold = (...f) => open.map((p, i) => { const k = Math.floor((i - 1) / 4), j = (i - 1) % 4; if (!i || !f.includes(k) || !k) return p; const m = open[1 + 4 * k]; return { x: m.x, y: m.y + [0, -.02, -.005, .015][j], z: [0, -.015, -.03, -.015][j] }; });

test('an open hand has five fingers up', () => { assert.deepEqual(fingers(open), [1, 1, 1, 1, 1]); assert.equal(gesture(open, flat), 'Open hand'); });
test('folded fingers are not counted', () => { assert.deepEqual(fingers(fold(1, 2, 3, 4)).slice(1), [0, 0, 0, 0]); assert.deepEqual(fingers(fold(3, 4)).slice(1), [1, 1, 0, 0]); });
test('distance from the camera does not matter', () => assert.deepEqual(fingers(open.map(p => ({ x: p.x * 9, y: p.y * 9, z: 0 }))), [1, 1, 1, 1, 1]));
test('game rules', () => { for (const [a, b, w] of [['Rock', 'Scissors', 'you'], ['Scissors', 'Paper', 'you'], ['Paper', 'Rock', 'you'], ['Rock', 'Paper', 'me'], ['Rock', 'Rock', 'draw']]) assert.equal(winner(a, b), w); assert.equal(rps('Fist'), 'Rock'); assert.equal(rps('Horns'), null); });
test('guide says what to do', () => {
  const g = { x: .3, y: .07, w: .4, h: .84 }, put = (s, dx = 0) => flat.map(p => ({ x: .5 + dx + (p.x - .47) * .4 * s, y: .49 + (p.y - .5) * .84 * s }));
  assert.equal(aligned(put(1), g), 'ok'); assert.equal(aligned(put(.4), g), 'Move closer'); assert.equal(aligned(put(1, .3), g), 'Centre your hand');
});
test('report', () => { const r = report(open); assert.equal(Math.max(...r.lengths), 1); assert.ok(r.spread > 10 && r.spread < 90); });
