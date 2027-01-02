// The server stays up: broken addresses, rude hang-ups, a part that fails, and a server that freezes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openDb } from '../src/db.js';
import { createWorld } from '../src/world.js';

const ROOT = path.join(import.meta.dirname, '..'), wait = ms => new Promise(r => setTimeout(r, ms));
const freePort = () => new Promise(r => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
const raw = (port, text, rude) => new Promise(r => { let o = ''; const c = net.connect(port, '127.0.0.1', () => { c.write(text); if (rude) c.resetAndDestroy(); }); c.on('data', d => { o += d; }); c.on('close', () => r(o.split('\r\n')[0])); c.on('error', () => r('')); setTimeout(() => c.destroy(), 2000).unref(); });

test('broken addresses and rude hang-ups do not stop the server', async () => {
  const port = await freePort(), p = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'src/main.js'], { cwd: ROOT, env: { ...process.env, PORT: String(port), DB_PATH: ':memory:' } });
  let dead = false; p.on('exit', () => { dead = true; });
  try {
    await new Promise(r => p.stdout.on('data', d => { if (/listening/.test(String(d))) r(); }));
    const up = 'Host: x\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n', plain = 'Host: x\r\nConnection: close\r\n\r\n';
    assert.match(await raw(port, 'GET // HTTP/1.1\r\n' + plain), /400/);
    assert.match(await raw(port, 'GET http://[ HTTP/1.1\r\n' + plain), /400/);
    assert.match(await raw(port, 'GET // HTTP/1.1\r\n' + up), /404/);
    for (let i = 0; i < 20; i++) await raw(port, 'GET /nothing HTTP/1.1\r\n' + up, true);
    assert.match(await raw(port, 'GET /health HTTP/1.1\r\n' + plain), /200/); assert.equal(dead, false);
  } finally { p.kill(); }
});

test('one part that fails does not stop the others', async () => {
  const lines = [], w = createWorld({ db: openDb(':memory:'), log: (...a) => lines.push(a.join(' ')) });
  let n = 0; w.football.tick = () => { n++; throw new Error('broken on purpose'); };
  w.start(); try { await wait(400); } finally { w.stop(); }
  assert.ok(n > 2, 'it is tried again'); assert.equal(lines.filter(l => /broken on purpose/.test(l)).length, 1, 'and written down once');
});

test('a frozen server is ended, a busy one is not', async () => {
  const g = pathToFileURL(path.join(ROOT, 'src/guard.js')).href, go = code => new Promise(r => { const t = Date.now(), p = spawn(process.execPath, ['--input-type=module', '-e', `import { guard } from '${g}'; guard({ ms: 1500 }); ${code}`]); let o = ''; p.stdout.on('data', d => { o += d; }); p.on('exit', (c, s) => r({ c, s, o, ms: Date.now() - t })); });
  const hog = ms => `const e = Date.now() + ${ms}; while (Date.now() < e);`;
  const [frozen, busy] = await Promise.all([go(`setTimeout(() => { ${hog(20000)} }, 300);`), go(`setTimeout(() => { ${hog(600)} }, 300); setTimeout(() => process.exit(7), 2500);`)]);
  assert.match(frozen.o, /frozen/); assert.notEqual(frozen.c, 0); assert.ok(frozen.ms < 9000, 'ended in time'); assert.equal(busy.c, 7);
});
