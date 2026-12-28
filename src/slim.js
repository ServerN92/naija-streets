/* iPhone edition: thinning shapes takes 50 to 300 ms each, so it is done here, beside the game, never in the middle of a frame.
   In: {id, jobs:[{ix,pos,n,err,opt}]} (n = triangles to aim for). Out: {id, out:[Uint32Array|null]}. */
import { MeshoptSimplifier as MS } from './libs/meshopt_simplifier.js';
onmessage = async e => { await MS.ready; const { id, jobs } = e.data; const out = jobs.map(j => { try { return MS.simplify(j.ix, j.pos, 3, j.n * 3, j.err, j.opt || [])[0]; } catch (q) { return null; } }); postMessage({ id, out }, out.filter(Boolean).map(a => a.buffer)); };
postMessage({ ready: true });
