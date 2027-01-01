// Makes the city map of the owner's page from the game itself: server/src/adminmap.webp (the picture) and adminmap.json (its edges and the places).
// Run it again when the city gets a new area:  node tools/admin_map.mjs   (needs Chrome; about 30 seconds)
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'server/src/'), zz = ms => new Promise(r => setTimeout(r, ms));
const CHROME = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(f => fs.existsSync(f));
const MT = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
// added to the game in memory only: draws the whole city once more, larger, and hands over the names
const ASK = `\n;window.__adminMap=()=>{ const B=MMB, k=Math.min(.6,2200/Math.max(B.x1-B.x0,B.z1-B.z0)), c=document.createElement('canvas'); c.width=Math.round((B.x1-B.x0)*k); c.height=Math.round((B.z1-B.z0)*k); const g=c.getContext('2d',{willReadFrequently:true}); g.scale(k,k); g.translate(-B.x0,-B.z0); drawWorldMap(g,B.x0,B.z0,B.x1,B.z1,true);
  return { b:[B.x0,B.z0,B.x1,B.z1].map(Math.round), w:c.width, h:c.height, places:PLACES.filter(p=>p.name&&!p.minor&&p.name!=='Footbridge').map(p=>[p.name,Math.round(p.x),Math.round(p.z),p.kind||'']), areas:DISTRICTS.map(d=>[d.n,Math.round(d.x),Math.round(d.z)]), img:c.toDataURL('image/webp',.62) }; };`;
const web = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; let b; try { b = fs.readFileSync(path.join(ROOT, path.normalize(p))); } catch (e) { r.writeHead(404); return r.end(); } if (p === '/src/game.js') b = Buffer.concat([b, Buffer.from(ASK)]); r.writeHead(200, { 'Content-Type': MT[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(b); });
await new Promise(r => web.listen(0, '127.0.0.1', r)); const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'nsmap-'));
const ch = spawn(CHROME, ['--headless=new', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir=' + prof, 'about:blank'], { stdio: 'ignore' });
let ok = 1;
try {
  let port; for (let i = 0; i < 80 && !port; i++) { await zz(200); try { port = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { /* not yet */ } }
  const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'), ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  let id = 0; const Q = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); if (Q.has(m.id)) { Q.get(m.id)(m.result); Q.delete(m.id); } };
  const S = (method, params = {}) => new Promise(r => { Q.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }), E = async t => { const r = await S('Runtime.evaluate', { expression: t, returnByValue: true }); return r && r.result && r.result.value; };
  await S('Page.navigate', { url: `http://127.0.0.1:${web.address().port}/` }); let M = null; for (let i = 0; i < 90 && !M; i++) { await zz(1000); if (await E('typeof window.__adminMap')  === 'function') M = await E('(()=>{ try{ const m=__adminMap(); return m.places.length>20?m:null; }catch(e){ return null; } })()'); }
  if (!M) throw Error('the game did not open');
  const img = Buffer.from(M.img.split(',')[1], 'base64'); delete M.img; const seen = new Set(); M.places = M.places.filter(p => { const k = p[0] + '|' + Math.round(p[1] / 30) + '|' + Math.round(p[2] / 30); return !seen.has(k) && seen.add(k); });
  fs.writeFileSync(OUT + 'adminmap.webp', img); fs.writeFileSync(OUT + 'adminmap.json', JSON.stringify(M)); console.log(`map ${M.w}x${M.h}, ${Math.round(img.length / 1024)} KB, ${M.places.length} places, ${M.areas.length} areas, edges ${M.b}`); ok = 0;
} catch (e) { console.log('FAILED:', e.message); }
if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(ch.pid), '/T', '/F'], { stdio: 'ignore' }); else ch.kill();
web.close(); await zz(500); try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) { /* the browser still holds it */ } process.exit(ok);
