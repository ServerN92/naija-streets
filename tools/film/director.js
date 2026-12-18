// Director toolkit for the Naija Streets trailers: frame-by-frame capture (fixed 1/30 s per frame, H.264 MP4) + shot scripts in game time.
window.D=(()=>{ const F=__ns.film, P=()=>F.P, V=(x,y,z)=>new (P().THREE.Vector3)(x,y,z);
  const D={fps:30,W:1080,H:1920,muxLib:null,
  async setup(){ F.nosave(true); F.hud(false); F.size(D.W,D.H); F.give(); D.muxLib=D.muxLib||await import('https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/build/mp4-muxer.mjs'); return 'ready'; },
  // record one shot: script={name,dur,cam(t,cam,P,dt),ev:[[t,fn],..],ts(t)->speed,before(P)}
  shoot(S){ return new Promise(async (res)=>{ const M=D.muxLib, gl=__ns.renderer.domElement, p=P();
    const mux=new M.Muxer({target:new M.ArrayBufferTarget(),video:{codec:'avc',width:D.W,height:D.H,frameRate:D.fps},fastStart:'in-memory'});
    const enc=new VideoEncoder({output:(c,m)=>mux.addVideoChunk(c,m),error:e=>console.warn('enc',e)});
    enc.configure({codec:'avc1.640034',width:D.W,height:D.H,bitrate:S.bitrate||24e6,framerate:D.fps,latencyMode:'quality'});
    D.log=[]; D.n=0; let t=0,n=0,ei=0; const ev=(S.ev||[]).slice().sort((a,b)=>a[0]-b[0]), N=Math.round(S.dur*D.fps), warm=S.warm??6; let w=0;
    if(S.before) await S.before(p);
    F.step(1/D.fps); F.ts(1);
    F.fn((dt,cam)=>{ const P2=P(); D.guard(P2); P2.FIGHT.hp=100; P2.FIGHT.ko=false; const sp=S.ts?S.ts(t):1; F.ts(sp); S.cam(t,cam,P2,dt); cam.updateMatrixWorld(); });
    F.post(()=>{ if(w<warm){ w++; return; } const P2=P(); while(ei<ev.length&&ev[ei][0]<=t){ try{ ev[ei][1](P2); }catch(e){ console.warn('ev',e); } ei++; }
      const fr=new VideoFrame(gl,{timestamp:Math.round(n*1e6/D.fps),duration:Math.round(1e6/D.fps)}); enc.encode(fr,{keyFrame:n%30===0}); fr.close(); n++; D.n=n;
      t+=(S.ts?S.ts(t):1)/D.fps; D.prog=n+'/'+N;
      if(n>=N){ F.post(null); F.fn(null); F.step(0); F.ts(1); (async()=>{ await enc.flush(); mux.finalize(); const b=new Blob([mux.target.buffer],{type:'video/mp4'});
        D.takes=D.takes||{}; const nm=S.name+'_'+Date.now().toString(36)+'.mp4'; D.takes[nm]=b; D.save(nm);
        D.last={name:nm,mb:+(b.size/1e6).toFixed(1),frames:n,log:D.log.slice()}; res(D.last); })(); } }); }); },
    // camera helpers
  // a person with no position (NaN) spreads it to everyone they bump into: take them out, and put her back where she last was
  guard(P2){ const pl=P2.player; if(isFinite(pl.x)&&isFinite(pl.z)){ D.ok={x:pl.x,z:pl.z}; } else if(D.ok){ pl.x=D.ok.x; pl.z=D.ok.z; pl.speed=0; D.mark('nanfix'); } for(const q of P2.peds) if(q.state!=='off'&&(!isFinite(q.x)||!isFinite(q.z))){ q.state='off'; q.x=0; q.z=0; } },
  save(nm){ const b=D.takes[nm]; if(!b) return null; const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=nm; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },120000); return nm; },
  lerp:(a,b,k)=>a+(b-a)*k, ease:k=>k<0?0:k>1?1:k*k*(3-2*k),
  head(){ const b=F.bones(); return b.Head||b.Spine2; },
  orbit(cam,c,{r=4,h=1.5,a=0,ty=1.2,fov=40}){ cam.position.set(c.x+Math.sin(a)*r,h,c.z+Math.cos(a)*r); cam.lookAt(c.x,ty,c.z); if(cam.fov!==fov){ cam.fov=fov; cam.updateProjectionMatrix(); } },
  // steer her: walk/run toward a point (game-time), face a point
  steer(P,x,z,run){ const pl=P.player, a=Math.atan2(x-pl.x,z-pl.z), d=Math.hypot(x-pl.x,z-pl.z); P.camState.yaw=a; P.K.w=d>.6; P.K.shift=!!run&&d>.6; return d; },
  stop(P){ P.K.w=false; P.K.shift=false; },
  face(P,x,z){ P.player.yaw=Math.atan2(x-P.player.x,z-P.player.z); },
  nearestFoe(P,list){ let best=null,bd=1e9; for(const q of list){ if(!q||q.state==='off'||q.state==='dead'||q.state==='down'||q.state==='getup') continue; const d=Math.hypot(q.x-P.player.x,q.z-P.player.z); if(d<bd){ bd=d; best=q; } } return best; },
  key:(k)=>{ D.mark('key_'+k); F.key(k,true); setTimeout(()=>F.key(k,false),30); },
  mark:(type)=>{ (D.log||(D.log=[])).push([D.n||0,type]); } };
  return D; })();

export default window.D;
