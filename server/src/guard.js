// Watches the server from beside it. A server that hangs still holds its port, so the host sees nothing wrong and players
// wait for ever. Here a second thread looks for a heartbeat; no beat for `ms` and it ends the process, and the host starts a new one.
import { Worker } from 'node:worker_threads';
const EYE = `const { workerData: w } = require('node:worker_threads'), fs = require('node:fs'), beat = new Int32Array(w.buf); let last = 0, t = Date.now(), look = t;
setInterval(() => { const b = Atomics.load(beat, 0), n = Date.now(); if (b !== last || n - look > w.ms / 2) { last = b; t = n; }   // (the whole machine was asleep: start counting again)
  look = n; if (n - t > w.ms) { try { fs.writeSync(1, new Date().toISOString() + ' error frozen for ' + (n - t) + ' ms: ending, the host starts a new one\\n'); } catch (e) {} process.kill(process.pid, 'SIGKILL'); } }, Math.min(2000, w.ms / 5));`;
export function guard({ ms = 30e3, log = console.log } = {}) {
  const buf = new SharedArrayBuffer(4), beat = new Int32Array(buf);
  const w = new Worker(EYE, { eval: true, execArgv: [], workerData: { buf, ms }, resourceLimits: { maxOldGenerationSizeMb: 16 } }); w.unref(); w.on('error', e => log('error', 'the freeze guard stopped', e && e.message));
  const t = setInterval(() => Atomics.add(beat, 0, 1), Math.min(1000, ms / 10)); t.unref();
  return () => { clearInterval(t); return w.terminate(); };
}
