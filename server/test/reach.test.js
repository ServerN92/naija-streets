// Every kind of message these works send must be let in by the page (src/online.js), or the player sees nothing happen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
test('the page listens to every message of the park, the police, the businesses and the seller', () => {
  const page = read('../../src/online.js'), miss = [];
  for (const f of ['park', 'law', 'biz', 'deal']) for (const m of read(`../src/${f}.js`).matchAll(/\{ ?t: ?'([a-z$]+)'/g)) if (!page.includes(`'${m[1]}'`)) miss.push(f + ':' + m[1]);
  assert.deepEqual(miss, []);
});
test('what the page offers an officer is what the server takes', async () => {
  const { LAW } = await import('../src/law.js'), m = /\[n \* (\d+), n \* (\d+), n \* (\d+)\]\.map\(v => Math\.min\((\d+), v\)\)/.exec(read('../../src/police.js')); assert.ok(m);
  for (let n = 1; n <= 5; n++) for (const k of [m[1], m[2], m[3]]) { const v = Math.min(+m[4], n * k); assert.ok(v >= LAW.settle.min && v <= LAW.settle.max, n + ' stars ' + v); }
});
