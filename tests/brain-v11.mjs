// v0.11 — il colore del cervello è proporzionale alle sfide completate: la quota di superficie colorata è quella vera.
import assert from 'node:assert/strict';
import { geometry, fillShape } from '../ui/shell-brain.js';
const area = p => Math.abs(p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
for (const [id, poly] of Object.entries(geometry().regions)) {
  assert.deepEqual(fillShape(poly, 0), []); assert.equal(fillShape(poly, 1), poly);
  for (let n = 1; n < 6; n++) assert(Math.abs(area(fillShape(poly, n / 6)) / area(poly) - n / 6) < .01, `${id} ${n}/6`);
}
console.log('PASS v0.11 — brain: coloured share equals completed challenges in all five areas.');
