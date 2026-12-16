// NiZ stdio <-> Unreal 5.9 MCP (Streamable HTTP) bridge.
// Adds params._meta {protocolVersion, clientCapabilities} to every message (UE 5.9 requires it).
// No dependencies; Node 18+.
const URL_ = process.argv[2] || 'http://127.0.0.1:8000/mcp';
let session = null, proto = '2025-11-25', caps = {};
const log = (...a) => process.stderr.write('[ue-bridge] ' + a.join(' ') + '\n');
const out = (m) => process.stdout.write(JSON.stringify(m) + '\n');

function addMeta(m) {
  if (m.method) {
    m.params = m.params || {};
    m.params._meta = Object.assign({}, m.params._meta || {}, { protocolVersion: proto, clientCapabilities: caps });
  }
  return m;
}

async function send(m) {
  if (m.method === 'initialize') {
    caps = (m.params && m.params.capabilities) || {};
    if (m.params && m.params.protocolVersion) proto = m.params.protocolVersion;
  }
  addMeta(m);
  const h = { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream', 'MCP-Protocol-Version': proto };
  if (session) h['Mcp-Session-Id'] = session;
  let r;
  try { r = await fetch(URL_, { method: 'POST', headers: h, body: JSON.stringify(m) }); }
  catch (e) {
    log('POST failed:', e.message);
    if (m.id !== undefined) out({ jsonrpc: '2.0', id: m.id, error: { code: -32000, message: 'Unreal not reachable at ' + URL_ + ' (is the editor open?)' } });
    return;
  }
  const sid = r.headers.get('mcp-session-id'); if (sid) session = sid;
  const ct = r.headers.get('content-type') || '';
  const text = await r.text();
  if (!text.trim()) return;
  const handle = (s) => {
    let j; try { j = JSON.parse(s); } catch { log('bad json:', s.slice(0, 200)); return; }
    for (const x of Array.isArray(j) ? j : [j]) {
      if (m.method === 'initialize' && x.result && x.result.protocolVersion) proto = x.result.protocolVersion;
      if (x.id === undefined && !x.method) continue;
      out(x);
    }
  };
  if (ct.includes('text/event-stream')) {
    for (const ev of text.split(/\r?\n\r?\n/)) {
      const data = ev.split(/\r?\n/).filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n');
      if (data) handle(data);
    }
  } else handle(text);
}

let buf = '', chain = Promise.resolve();
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => {
  buf += d; let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
    if (!line) continue;
    let m; try { m = JSON.parse(line); } catch { log('bad stdin line'); continue; }
    chain = chain.then(() => send(m)).catch(e => log('err', e.message));
  }
});
process.stdin.on('end', () => chain.then(() => process.exit(0)));
log('bridge up ->', URL_);
