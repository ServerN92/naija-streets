// the page shows the teacher's classes, pay and rules from its own list (src/teach.js): it must say what the server pays
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { TCH } from '../src/teacher.js'; import { CLASSES, OPEN, PER_DAY, SEASON, YES, STAR } from '../../src/teach.js';
test('the page and the server have the same classes, pay and rules', () => { assert.deepEqual(CLASSES, TCH.classes.map(q => [q[0], q[1]])); assert.deepEqual([OPEN, PER_DAY, SEASON, YES, STAR], [TCH.open, TCH.perDay, TCH.season, TCH.yes, TCH.star]); });
