/* ================= your phone =================
   A smartphone in your hand: home screen with widgets and apps, like a real one.
   Apps: Phone (contacts, keypad, calls — 112 brings the police), Messages, Gist (the Lagos social feed: what people
   post and what is happening around you), Camera (photos and selfies of the game), Photos, Naija Ride, Oya Work, Maps,
   Wallet, Weather, Settings. The game passes in `api` (its own functions); this file only draws and runs the phone. */

const CSS = `
.iph-wrap{position:absolute;right:calc(14px + var(--sr));bottom:calc(10px + var(--sb));z-index:7;pointer-events:auto;display:flex;align-items:flex-start;gap:10px}
/* the buttons beside the phone: Close, Home, Back. Big, round and named, so nobody has to guess */
.iph-side{display:flex;flex-direction:column;align-items:center;gap:12px;padding-top:4px;min-width:60px;margin-right:4px}
.iph-sb{display:flex;flex-direction:column;align-items:center;gap:5px;border:none;background:none;padding:0;color:#fff;cursor:pointer;font-family:var(--fb,system-ui);font-weight:700;font-size:13px;line-height:1;letter-spacing:.03em;text-transform:uppercase;text-shadow:0 1px 3px rgba(0,0,0,.9)}
.iph-sb i{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:rgba(12,14,18,.8);border:1.5px solid rgba(255,255,255,.28);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 4px 14px rgba(0,0,0,.4);transition:transform .12s,opacity .2s}
.iph-sb svg{width:22px;height:22px}
.iph-sb.home i{background:#fff;color:#0e1014;border-color:#fff}
.iph-sb:active i{transform:scale(.88)}
.iph-sb:disabled{opacity:.32;cursor:default}
.iph-sb.home.ping i{animation:sbPing 1.3s ease-out 3}
@keyframes sbPing{0%{box-shadow:0 0 0 0 rgba(255,255,255,.75)}100%{box-shadow:0 0 0 18px rgba(255,255,255,0)}}
@media (max-height:440px){.iph-side{gap:8px;padding-top:0}.iph-sb i{width:42px;height:42px}.iph-sb{font-size:11px;gap:3px}}
/* what the phone itself says when you do something (no popups from outside) */
.iph-hud{position:absolute;left:50%;bottom:15cqw;transform:translateX(-50%);z-index:70;background:rgba(36,36,42,.94);color:#fff;font-size:3.6cqw;font-weight:600;padding:2.2cqw 4.4cqw;border-radius:6cqw;white-space:nowrap;max-width:86%;overflow:hidden;text-overflow:ellipsis;pointer-events:none;animation:hudIn .22s ease-out;box-shadow:0 2cqw 5cqw rgba(0,0,0,.4)}
@keyframes hudIn{from{opacity:0;transform:translate(-50%,40%)}to{opacity:1;transform:translateX(-50%)}}
.iph{--w:clamp(284px,calc((100vh - 70px - var(--st) - var(--sb)) * .465),330px);width:var(--w);height:min(calc(var(--w) * 2.16),calc(100vh - 24px - var(--st) - var(--sb)));
  border-radius:calc(var(--w) * .165);background:#08080a;padding:calc(var(--w) * .03);box-sizing:border-box;container-type:inline-size;position:relative;
  box-shadow:0 0 0 1.5px #4a4d55,0 0 0 4px #17181c,0 0 0 5px #2b2d33,0 26px 60px rgba(0,0,0,.65);transform-origin:100% 100%;animation:iphUp .32s cubic-bezier(.2,.9,.25,1)}
/* held upright: the phone gets smaller so its three buttons stay on the screen */
@media (orientation:portrait) and (max-width:430px){.iph{--w:min(330px,calc(100vw - 92px))}.iph-wrap{right:calc(6px + var(--sr));gap:8px}}
@keyframes iphUp{from{transform:translateY(40%) scale(.92);opacity:0}to{transform:none;opacity:1}}
.iph::before{content:'';position:absolute;right:-6px;top:22%;width:3px;height:12%;border-radius:2px;background:#2b2d33}
.iph::after{content:'';position:absolute;left:-6px;top:18%;width:3px;height:7%;border-radius:2px;background:#2b2d33;box-shadow:0 calc(var(--w) * .2) 0 #2b2d33}
.iph-scr{position:relative;width:100%;height:100%;border-radius:calc(var(--w) * .135);overflow:hidden;background:#000;color:#fff;
  font-family:-apple-system,'SF Pro Text','Segoe UI',Roboto,'Helvetica Neue',system-ui,sans-serif;font-size:max(10.5px,4.3cqw);line-height:1.3;-webkit-user-select:none;user-select:none}
:where(.iph-scr) button{font-family:inherit;color:inherit;border:none;background:none;padding:0;cursor:pointer}
.iph-wall{position:absolute;inset:0;background-size:cover;background-position:center}
.iph-st{position:absolute;left:0;right:0;top:0;height:11.5cqw;display:flex;align-items:center;justify-content:space-between;padding:0 6.5cqw 0 8.5cqw;z-index:30;font-weight:600;font-size:4.1cqw;pointer-events:none;text-shadow:0 0 6px rgba(0,0,0,.25)}
.iph-isl{position:absolute;left:50%;top:2.6cqw;width:29cqw;height:8.4cqw;margin-left:-14.5cqw;border-radius:5cqw;background:#000;z-index:31;transition:width .35s,margin .35s,height .35s;display:flex;align-items:center;justify-content:center;gap:2cqw;font-size:3.2cqw;color:#7cff9c;overflow:hidden}
.iph-isl.wide{width:62cqw;margin-left:-31cqw;height:9.4cqw}
.iph-sig{display:flex;align-items:center;gap:1.1cqw;font-size:3.3cqw}
.iph-bars{display:inline-flex;align-items:flex-end;gap:.5cqw;height:2.8cqw}.iph-bars i{width:.85cqw;background:#fff;border-radius:.3cqw}
.iph-bat{width:6.2cqw;height:2.9cqw;border:.35cqw solid rgba(255,255,255,.55);border-radius:.9cqw;padding:.3cqw;box-sizing:border-box;position:relative}
.iph-bat::after{content:'';position:absolute;right:-1cqw;top:.8cqw;width:.6cqw;height:1.1cqw;border-radius:0 .3cqw .3cqw 0;background:rgba(255,255,255,.55)}
.iph-bat i{display:block;height:100%;background:#fff;border-radius:.4cqw}
.iph-scr:has(>.iph-app.light) .iph-st{color:#16181d;text-shadow:none}.iph-scr:has(>.iph-app.light) .iph-bat{border-color:rgba(0,0,0,.5)}.iph-scr:has(>.iph-app.light) .iph-bat::after{background:rgba(0,0,0,.5)}.iph-scr:has(>.iph-app.light) .iph-bars i,.iph-scr:has(>.iph-app.light) .iph-bat i{background:#16181d}
.iph-home{position:absolute;inset:0;transition:transform .3s,opacity .3s,filter .3s}
.iph-scroll{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;padding:13.5cqw 5.5cqw 30cqw;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:none}.iph-scroll::-webkit-scrollbar{display:none}   /* the apps scroll up under the dock when the screen is short (a phone held sideways) */
.iph-home.away{transform:scale(.9);opacity:0;filter:blur(4px);pointer-events:none}
.iph-wid{display:grid;grid-template-columns:1fr 1fr;gap:4.6cqw;margin-bottom:5cqw}
.iph-w{height:40cqw;border-radius:6cqw;padding:3.6cqw 4cqw;box-sizing:border-box;background:rgba(30,30,40,.35);backdrop-filter:blur(14px) saturate(1.4);-webkit-backdrop-filter:blur(14px) saturate(1.4);display:flex;flex-direction:column;justify-content:space-between;text-align:left}
.iph-w small{font-size:3.1cqw;font-weight:600;opacity:.85;text-transform:uppercase;letter-spacing:.03em}
.iph-w .ph-big{font-size:11cqw;font-weight:300;line-height:1}
.iph-w .mid{font-size:4cqw;font-weight:600}
.iph-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:4.4cqw 0;justify-items:center}
.iph-groups{display:flex;flex-wrap:wrap;gap:3cqw}.iph-grp{flex:1 1 100%;box-sizing:border-box;background:rgba(18,20,32,.42);border-radius:5cqw;padding:2.8cqw 1cqw 3.4cqw}.iph-grp.half{flex:1 1 40%}.iph-grp.half .iph-grid{grid-template-columns:repeat(2,1fr)}.iph-gt{font-size:max(9.5px,3.5cqw);font-weight:700;margin:0 0 2.6cqw 3cqw;text-shadow:0 1px 3px rgba(0,0,0,.45)}
.iph-ask{display:flex;align-items:center;gap:2.4cqw;width:100%;box-sizing:border-box;margin:3.4cqw 0;padding:2.4cqw 3.4cqw;border-radius:4cqw;background:rgba(255,255,255,.9);color:#15171c;font-size:max(10px,3.7cqw);font-weight:700;text-align:left}.iph-ask b{display:grid;place-items:center;width:6cqw;height:6cqw;border-radius:50%;background:#0a84ff;color:#fff;font-size:4cqw;flex:none}
.sv-chips{display:flex;gap:1.8cqw;overflow-x:auto;margin:0 -4cqw 3.4cqw;padding:0 4cqw;scrollbar-width:none;touch-action:pan-x}.sv-chips::-webkit-scrollbar{display:none}.sv-chips button{flex:none;padding:2cqw 3.2cqw;border-radius:9cqw;background:#fff;color:#15171c;font-size:max(10px,3.5cqw);font-weight:700;box-shadow:0 1px 2px rgba(0,0,0,.08)}.sv-chips button.on{background:#0f8f86;color:#fff}
.sv-av{width:11.5cqw;height:11.5cqw;border-radius:50%;flex:none;display:grid;place-items:center;font-size:6cqw;background:#dff3f1;position:relative}.sv-av img{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;object-fit:cover}.sv-av.live::after{content:'';position:absolute;right:0;bottom:0;width:2.8cqw;height:2.8cqw;border-radius:50%;background:#22c55e;border:.6cqw solid #fff}
.sv-li.lg .sv-av{width:17cqw;height:17cqw}.sv-me{display:flex;gap:3.4cqw;align-items:center;margin:0 0 3.4cqw;padding:2.6cqw;border-radius:3.6cqw;background:#eef5f4}.sv-me img{width:21cqw;height:21cqw;border-radius:3.4cqw;object-fit:cover;object-position:50% 20%;flex:none}.sv-me b,.sv-me span,.sv-me strong,.sv-me small{display:block}.sv-me b{font-size:max(12px,4.6cqw)}.sv-me span{font-size:max(10px,3.5cqw);opacity:.75}.sv-me strong{font-size:max(13px,5cqw);margin:.6cqw 0}.sv-me small{font-size:max(9px,3cqw);opacity:.65}
.sv-li .tx small{white-space:normal;line-height:1.25;opacity:.7}.sv-li .tx b{white-space:normal;line-height:1.15}.sv-btn{flex:none;min-width:17cqw;min-height:9cqw;padding:1.6cqw 2.8cqw;border-radius:3cqw;background:#0f8f86;color:#fff;font-size:max(10px,3.5cqw);font-weight:800}.sv-btn.off{background:#d9dce1;color:#6b7077}.sv-btn.gray{background:#eceef1;color:#b3261e}
.dy-g{display:grid;grid-template-columns:repeat(4,1fr);gap:1.8cqw;margin-top:2.6cqw}.dy-d{border-radius:3cqw;background:rgba(255,255,255,.1);padding:1.8cqw .6cqw;text-align:center;border:2px solid transparent}.dy-d small{display:block;font-size:2.9cqw;opacity:.8}.dy-d i{display:block;font-style:normal;font-size:6cqw;line-height:1.25}.dy-d b{font-size:3.3cqw}.dy-d.got{opacity:.55}.dy-d.now{border-color:#ffd54a;background:rgba(255,213,74,.22)}.dy-d.king{grid-column:span 2;background:linear-gradient(135deg,rgba(255,213,74,.35),rgba(255,140,30,.25))}
.sv-bar{height:1.7cqw;border-radius:2cqw;background:#e3e6ea;overflow:hidden;margin-top:1.3cqw}.sv-bar i{display:block;height:100%;border-radius:2cqw}.sv-form{padding:3cqw 3.4cqw}.sv-pr{display:flex;align-items:center;justify-content:space-between;gap:2cqw;margin:0 0 3cqw}.sv-pr button{width:11cqw;height:9cqw;border-radius:3cqw;background:#eceef1;color:#15171c;font-size:5cqw;font-weight:800}.sv-pr b{font-size:max(12px,5cqw)}
.iph-ic{display:flex;flex-direction:column;align-items:center;gap:1.3cqw;width:19cqw;position:relative}
.iph-ic span{font-size:max(8.5px,2.95cqw);font-weight:500;text-shadow:0 1px 3px rgba(0,0,0,.5);white-space:nowrap}
.iph-ico{width:15cqw;height:15cqw;border-radius:3.7cqw;display:grid;place-items:center;box-shadow:0 1cqw 2.4cqw rgba(0,0,0,.28);position:relative;overflow:hidden}
.iph-ico svg{width:62%;height:62%}
.iph-ic:active .iph-ico{filter:brightness(.75)}
.iph-badge{position:absolute;right:.4cqw;top:-1.2cqw;min-width:5.2cqw;height:5.2cqw;border-radius:2.6cqw;background:#ff3b30;color:#fff;font-size:3.2cqw;font-weight:700;display:grid;place-items:center;padding:0 1.2cqw;box-sizing:border-box;z-index:2}
.iph-dots{display:flex;justify-content:center;gap:1.6cqw;margin:4cqw 0}.iph-dots i{width:1.8cqw;height:1.8cqw;border-radius:50%;background:rgba(255,255,255,.4)}.iph-dots i.on{background:#fff}
.iph-dock{position:absolute;left:3.4cqw;right:3.4cqw;bottom:3.4cqw;height:22cqw;border-radius:8.5cqw;background:rgba(255,255,255,.2);backdrop-filter:blur(16px) saturate(1.5);-webkit-backdrop-filter:blur(16px) saturate(1.5);display:flex;align-items:center;justify-content:space-around}
.iph-dock .iph-ic span{display:none}
.iph-bar{position:absolute;left:50%;bottom:1.7cqw;width:34cqw;height:1.4cqw;margin-left:-17cqw;border-radius:1cqw;background:#fff;z-index:40;opacity:.9}
.iph-barhit{position:absolute;left:25%;right:25%;bottom:0;height:6cqw;z-index:41}
.iph-app{position:absolute;inset:0;background:#0d0f13;display:flex;flex-direction:column;z-index:20;animation:iphApp .26s cubic-bezier(.2,.9,.3,1)}
.iph-app.light{background:#f2f2f7;color:#111}
@keyframes iphApp{from{transform:scale(.35);opacity:0;border-radius:20cqw}to{transform:none;opacity:1}}
.iph-nav{flex:none;padding:12.5cqw 4.6cqw 2cqw;display:flex;align-items:flex-end;justify-content:space-between;gap:2cqw;min-height:9cqw}
.iph-nav h1{margin:0;font-size:7.6cqw;font-weight:800;letter-spacing:-.02em;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.iph-back{min-height:max(38px,11cqw);min-width:max(44px,16cqw);margin:-3cqw 0 -2.4cqw -1cqw;padding:0 1cqw!important;font-size:4.4cqw;color:#0a84ff!important;display:flex;align-items:center;gap:.6cqw;white-space:nowrap}
.iph-back b{font-size:7cqw;line-height:.8;font-weight:400}
.iph-act{font-size:6.4cqw;color:#0a84ff!important;min-width:8cqw}
.iph-body{flex:1;overflow-y:auto;overflow-x:hidden;padding:1cqw 4.2cqw 9cqw;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;user-select:text;-webkit-user-select:text}
.iph-body::-webkit-scrollbar{width:0}
.iph-seg{display:flex;background:rgba(118,118,128,.24);border-radius:2.4cqw;padding:.6cqw;margin:0 0 3cqw}.iph-seg button{flex:1;padding:1.6cqw 0;border-radius:1.9cqw;font-size:3.5cqw;font-weight:600;color:inherit;opacity:.85}.iph-seg button.on{background:rgba(255,255,255,.18);opacity:1}
.light .iph-seg button.on{background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.15)}
.iph-list{background:rgba(255,255,255,.06);border-radius:3.6cqw;overflow:hidden;margin:0 0 4cqw}.light .iph-list{background:#fff}
.iph-li{display:flex;align-items:center;gap:3cqw;width:100%;padding:2.6cqw 3.4cqw;text-align:left;border-bottom:1px solid rgba(255,255,255,.07);box-sizing:border-box;min-height:12cqw}
.light .iph-li{border-bottom-color:rgba(0,0,0,.07)}
.iph-li:last-child{border-bottom:none}
.iph-li .tx{flex:1;min-width:0}.iph-li b{display:block;font-size:4cqw;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.iph-li small{display:block;font-size:3.2cqw;opacity:.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.iph-li .rt{font-size:3.3cqw;opacity:.6;white-space:nowrap}
.iph-av{flex:none;width:10cqw;height:10cqw;border-radius:50%;display:grid;place-items:center;font-size:5cqw;font-weight:700;color:#fff;overflow:hidden}
.iph-h{font-size:3.2cqw;text-transform:uppercase;letter-spacing:.05em;opacity:.55;margin:4cqw 1cqw 1.6cqw;font-weight:600}
.iph-btn{display:block;width:100%;padding:3cqw;border-radius:3cqw;font-weight:700;font-size:4cqw;background:#0a84ff;color:#fff!important;margin:2.4cqw 0;text-align:center}
.iph-btn.gray{background:rgba(255,255,255,.12)}.light .iph-btn.gray{background:#e5e5ea;color:#111!important}
.iph-btn.red{background:#ff3b30}
.iph-in{width:100%;box-sizing:border-box;padding:2.8cqw 3.4cqw;border-radius:3cqw;border:none;background:rgba(118,118,128,.24);color:inherit;font:inherit;font-size:max(12px,4cqw);outline:none;margin:0 0 2.4cqw}
.iph-chips{display:flex;flex-wrap:wrap;gap:1.8cqw;margin:1cqw 0 2.4cqw}.iph-chips button{padding:1.8cqw 3cqw;border-radius:4cqw;background:rgba(118,118,128,.24);font-size:3.5cqw;font-weight:600}
.iph-note{font-size:3.5cqw;opacity:.65;margin:2cqw 1cqw}
.fm-btn{flex:none;padding:1.6cqw 3cqw;border-radius:4cqw;background:#2e7d1f;color:#fff!important;font-size:3.2cqw;font-weight:700;white-space:nowrap}.fm-btn.off{background:rgba(120,120,128,.18);color:#333!important;font-weight:600}
/* the CBN app: the Central Bank's green and gold */
.cb-hero{margin:0 0 3cqw;padding:4cqw;border-radius:4cqw;background:linear-gradient(140deg,#0b5d3b,#063a25);color:#fff}.cb-hero small{display:block;opacity:.75;font-size:3.1cqw}.cb-hero b{display:block;font-size:5.6cqw;margin:.6cqw 0;color:#f3d27a}
.cb-bar{height:1.6cqw;border-radius:1cqw;background:rgba(255,255,255,.2);margin-top:2cqw;overflow:hidden}.cb-bar i{display:block;height:100%;background:#f3d27a}
.cb-ta{width:100%;box-sizing:border-box;min-height:34cqw;padding:3cqw;border-radius:3cqw;border:1px solid rgba(0,0,0,.12);background:#fff;color:#111;font:inherit;font-size:max(12px,3.7cqw);resize:vertical;outline:none}
.cb-ta.sm{min-height:16cqw}.cb-cnt{font-size:3cqw;opacity:.55;text-align:right;margin:1cqw 0 2cqw}
.cb-letter{white-space:pre-wrap;font-size:3.5cqw;line-height:1.4;background:#f6f3ea;border-radius:3cqw;padding:3cqw;margin:1.5cqw 0;color:#222}
.cb-row{display:flex;gap:2cqw;margin:1cqw 0 3cqw}.cb-row .fm-btn{flex:1;text-align:center;padding:2.4cqw;min-height:max(42px,12cqw)}.fm-btn.no{background:#c0392b}.fm-btn.cb{background:#0b5d3b}
.cb-st{display:inline-block;padding:.6cqw 2cqw;border-radius:2cqw;font-size:3cqw;font-weight:700;color:#fff;background:#888}.cb-st.wait{background:#d18b00}.cb-st.yes{background:#1d8a4e}.cb-st.no{background:#c0392b}
.iph-li.mine{background:rgba(91,33,182,.08)}.iph-li.mine b{color:#0b5d3b}
.cb-hero.wk{background:linear-gradient(140deg,#5b21b6,#2e1065)}
.sk-row{display:grid;grid-template-columns:1fr 1fr;gap:2cqw;padding:0 3.4cqw 3cqw}.sk-row .fm-btn{text-align:center;padding:2.2cqw}
.iph-li .rk-tag{flex:none;font-size:3cqw;font-weight:700;color:#5b21b6;white-space:nowrap}
.bc-box{margin:0 0 3cqw}.bc-drop{display:block;width:100%;box-sizing:border-box;text-align:center;padding:5cqw 3cqw;border-radius:4cqw;border:.6cqw dashed #14508f;background:#eaf2fb;color:#14305a!important}.bc-drop i{display:block;font-style:normal;font-size:8cqw}.bc-drop b{display:block;font-size:max(14px,4.4cqw);margin:1cqw 0 .6cqw}.bc-drop small{font-size:max(11.5px,3.3cqw);opacity:.8}.bc-drop.no{border-color:#9aa4b2;background:#eef0f3;color:#4a5361!important}
.bc-f{display:flex;align-items:center;gap:3cqw;width:100%;box-sizing:border-box;text-align:left;padding:2.6cqw;margin:0 0 2cqw;border-radius:4cqw;background:#fff;color:#1b1f24!important;box-shadow:0 1px 4px rgba(0,0,0,.12)}.bc-f.ok{background:#e9f7ee}.bc-ok{font-size:6cqw}
.bc-p{flex:none;width:27cqw;box-sizing:border-box;padding:1.6cqw 1cqw;text-align:center;background:#fbf5e6;border:1cqw solid #12284c;outline:.3cqw solid #c79a2e;outline-offset:-1.5cqw;color:#12284c}.bc-p i{display:block;font-style:normal;font-size:4.4cqw;line-height:1.1}.bc-p b{display:block;font-size:2.8cqw;line-height:1.1;color:#8c1d1d;margin:.4cqw 0}.bc-p small{display:block;font-size:2.1cqw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bc-t{flex:1;min-width:0}.bc-t b{display:block;font-size:max(12.5px,3.7cqw);line-height:1.2;overflow-wrap:anywhere}.bc-t small{display:block;font-size:max(11px,3.1cqw);opacity:.7;margin-top:.6cqw}.bc-bar{height:1.8cqw;border-radius:1cqw;background:#d6dde6;margin-top:1.6cqw;overflow:hidden}.bc-bar i{display:block;height:100%;background:#14508f;animation:bcup 1.4s ease-out both}@keyframes bcup{from{width:0}to{width:100%}}
.iph-app.light .iph-li small.wrap,.iph-li small.wrap{white-space:normal}
/* gist (social) */
.gx-post{background:rgba(255,255,255,.05);border-radius:4cqw;padding:3.4cqw;margin:0 0 3.4cqw}
.gx-hd{display:flex;align-items:center;gap:2.6cqw;margin-bottom:2cqw}.gx-hd .iph-av{width:9cqw;height:9cqw;font-size:4.6cqw}
.gx-hd b{font-size:3.8cqw;font-weight:700}.gx-hd small{display:block;font-size:3.1cqw;opacity:.55}
.gx-v{display:inline-grid;place-items:center;width:3.6cqw;height:3.6cqw;border-radius:50%;background:#1d9bf0;color:#fff;font-size:2.4cqw;margin-left:1cqw;vertical-align:.2cqw}
.gx-tx{font-size:3.9cqw;margin:0 0 2.4cqw;white-space:pre-wrap;word-wrap:break-word}
.gx-media{width:100%;aspect-ratio:1/1;border-radius:3cqw;overflow:hidden;margin-bottom:2.4cqw;display:grid;place-items:center;font-size:24cqw;background:#222;position:relative}
.gx-media img{width:100%;height:100%;object-fit:cover;display:block}
.gx-media em{position:absolute;left:3cqw;right:3cqw;bottom:3cqw;font-style:normal;font-size:4.2cqw;font-weight:800;text-align:center;text-shadow:0 1px 4px rgba(0,0,0,.6)}
.gx-acts{display:flex;gap:5cqw;font-size:3.6cqw;opacity:.85}.gx-acts button{display:flex;align-items:center;gap:1.2cqw}.gx-acts .liked{color:#ff3b5c}
.gx-cm{font-size:3.5cqw;margin:1.6cqw 0 0;opacity:.85}.gx-cm b{font-weight:700;margin-right:1cqw}
.gx-new{position:absolute;right:5cqw;bottom:8cqw;width:13cqw;height:13cqw;border-radius:50%;background:linear-gradient(135deg,#ff7a18,#d6249f);color:#fff!important;font-size:8cqw;box-shadow:0 2cqw 5cqw rgba(0,0,0,.45);z-index:5}
.gx-around{display:flex;gap:3cqw;align-items:center;padding:3cqw;border-radius:3.6cqw;background:rgba(255,255,255,.06);margin:0 0 2.4cqw}.gx-around i{font-style:normal;font-size:7cqw}
.gx-around b{display:block;font-size:3.8cqw}.gx-around small{font-size:3.2cqw;opacity:.6}
/* messages */
.mx-th{display:flex;flex-direction:column;gap:1.6cqw}
.mx-b{max-width:78%;padding:2.2cqw 3.4cqw;border-radius:4.4cqw;font-size:3.9cqw;white-space:pre-wrap;word-wrap:break-word}
.mx-b.them{align-self:flex-start;background:#26262a;border-bottom-left-radius:1.2cqw}.mx-b.me{align-self:flex-end;background:#0a84ff;border-bottom-right-radius:1.2cqw}
.mx-t{align-self:center;font-size:3cqw;opacity:.5;margin:2cqw 0}
/* calls */
.cx{position:absolute;inset:0;z-index:50;background:linear-gradient(180deg,#2c3e50,#0b0f17);display:flex;flex-direction:column;align-items:center;padding:20cqw 6cqw 8cqw;box-sizing:border-box;animation:iphApp .25s}
.cx .iph-av{width:26cqw;height:26cqw;font-size:12cqw;margin-bottom:3cqw}
.cx h2{margin:0;font-size:7.4cqw;font-weight:600}.cx p.s{margin:1cqw 0 0;opacity:.7;font-size:3.8cqw}
.cx-say{flex:1;width:100%;overflow-y:auto;margin:5cqw 0 3cqw;display:flex;flex-direction:column;gap:2cqw}
.cx-say div{background:rgba(255,255,255,.12);border-radius:3.6cqw;padding:2.4cqw 3.4cqw;font-size:3.8cqw;animation:iphApp .2s}
.cx-say div.me{background:rgba(10,132,255,.45);align-self:flex-end}
.cx-ch{width:100%;display:flex;flex-direction:column;gap:2cqw;margin-bottom:3cqw}.cx-ch button{padding:2.8cqw;border-radius:3cqw;background:rgba(255,255,255,.16);font-weight:600;font-size:3.8cqw}
.cx-end{width:17cqw;height:17cqw;border-radius:50%;background:#ff3b30;display:grid;place-items:center;flex:none}
.cx-end svg{width:52%;height:52%}
/* keypad */
.kp-num{text-align:center;font-size:9cqw;font-weight:300;min-height:12cqw;margin:2cqw 0 4cqw;letter-spacing:.06em}
.kp{display:grid;grid-template-columns:repeat(3,1fr);gap:4cqw 6cqw;padding:0 6cqw}
.kp button{aspect-ratio:1;border-radius:50%;background:rgba(255,255,255,.14);font-size:8cqw;font-weight:400;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
.kp button small{font-size:2.4cqw;letter-spacing:.15em;opacity:.8;margin-top:.6cqw}
.kp .call{background:#30d158}
/* photos */
.px-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:.8cqw;margin:0 -4.2cqw}.px-grid button{aspect-ratio:1;overflow:hidden;background:#222}.px-grid img{width:100%;height:100%;object-fit:cover;display:block}
.px-view img{width:100%;border-radius:2cqw;display:block;margin-bottom:2cqw}
/* wallet / weather */
.wx-card{border-radius:5cqw;padding:5cqw;margin:0 0 4cqw;background:linear-gradient(135deg,#0f9b58,#0b5e3c);box-shadow:0 2cqw 6cqw rgba(0,0,0,.35)}
.wx-card small{opacity:.8;font-size:3.3cqw}
.bk-top{display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:4cqw;letter-spacing:.02em}
.bk-top i{font-style:normal;font-size:3cqw;font-weight:600;opacity:.8}
.bk-acct{display:flex;align-items:center;gap:2cqw;margin:2.4cqw 0 0;font-size:4.6cqw;font-weight:700;letter-spacing:.06em;font-variant-numeric:tabular-nums}
.bk-acct button{font-size:3cqw;font-weight:700;padding:1cqw 2.4cqw;border-radius:3cqw;background:rgba(255,255,255,.22);letter-spacing:0}
.bk-row{display:flex;gap:2.4cqw}.bk-row .iph-btn{flex:1}
.bk-banks{display:flex;gap:1.8cqw;margin:0 0 2.4cqw}
.bk-banks button{flex:1;padding:2.4cqw 1cqw;border-radius:3cqw;font-size:3.2cqw;font-weight:700;background:rgba(118,118,128,.24);border:2px solid transparent;line-height:1.15}
.bk-banks button.on{color:#fff;border-color:#fff}
.bk-name{font-size:3.6cqw;font-weight:700;margin:-1cqw 1cqw 2.4cqw;min-height:4.4cqw}
.bk-name.ok{color:#30d158}.bk-name.bad{color:#ff6b5e}
.bk-lim{background:rgba(255,214,120,.12);border:1px solid rgba(255,214,120,.35);border-radius:4cqw;padding:3cqw 3.6cqw;margin:0 0 3cqw}.bk-lim b{display:block;font-size:3.9cqw;color:#ffd678}.bk-lim small{display:block;font-size:3.3cqw;opacity:.8;margin-top:.6cqw}
.bk-find{display:flex;gap:2cqw;align-items:stretch}.bk-find .iph-in{flex:1;min-width:0}.bk-find .iph-btn{width:auto;margin:0 0 2.4cqw;padding:0 5cqw}.bk-p{width:100%;text-align:left}.bk-chg{font-size:3.5cqw;font-weight:700;color:#0a84ff;padding:4.5cqw 3cqw;margin:-2cqw -1cqw}
.bk-fee{font-size:3.4cqw;opacity:.7;margin:0 1cqw 2cqw}
.bk-rc{background:rgba(255,255,255,.07);border-radius:4cqw;padding:4cqw;margin:0 0 3cqw}
.bk-rc div{display:flex;justify-content:space-between;gap:3cqw;font-size:3.6cqw;padding:1.2cqw 0;border-bottom:1px solid rgba(255,255,255,.07)}
.bk-rc div:last-child{border-bottom:none}.bk-rc div span{opacity:.6}.bk-rc div b{text-align:right}
.bk-ok{text-align:center;font-size:12cqw;margin:2cqw 0 0}.bk-big{text-align:center;font-size:7.5cqw;font-weight:800;margin:0 0 3cqw}
.bk-err{color:#ff6b5e;font-size:3.5cqw;font-weight:600;margin:0 1cqw 2cqw}.wx-card .ph-big{font-size:10cqw;font-weight:700;margin:1cqw 0}
.wt{text-align:center;padding-top:4cqw}.wt .t{font-size:22cqw;font-weight:200;line-height:1}.wt .c{font-size:5cqw;font-weight:600;margin:1cqw 0}
.wt-hours{display:flex;justify-content:space-between;background:rgba(255,255,255,.12);border-radius:4cqw;padding:3cqw;margin:5cqw 0}.wt-hours div{text-align:center;font-size:3.3cqw}.wt-hours i{display:block;font-style:normal;font-size:5.4cqw;margin:1cqw 0}
/* the camera: the game itself is the viewfinder */
.camui{position:fixed;inset:0;z-index:12;pointer-events:none;color:#fff;font-family:-apple-system,'Segoe UI',Roboto,system-ui,sans-serif}
.camui .g{position:absolute;inset:0;background:linear-gradient(90deg,transparent calc(33.3% - .5px),rgba(255,255,255,.28) calc(33.3% - .5px),rgba(255,255,255,.28) calc(33.3% + .5px),transparent calc(33.3% + .5px),transparent calc(66.6% - .5px),rgba(255,255,255,.28) calc(66.6% - .5px),rgba(255,255,255,.28) calc(66.6% + .5px),transparent calc(66.6% + .5px)),linear-gradient(0deg,transparent calc(33.3% - .5px),rgba(255,255,255,.28) calc(33.3% - .5px),rgba(255,255,255,.28) calc(33.3% + .5px),transparent calc(33.3% + .5px),transparent calc(66.6% - .5px),rgba(255,255,255,.28) calc(66.6% - .5px),rgba(255,255,255,.28) calc(66.6% + .5px),transparent calc(66.6% + .5px))}
.camui .top{position:absolute;left:0;right:0;top:0;padding:calc(10px + var(--st)) calc(16px + var(--sr)) 10px calc(16px + var(--sl));display:flex;justify-content:space-between;align-items:center;background:linear-gradient(rgba(0,0,0,.45),transparent)}
.camui .side{position:absolute;right:calc(18px + var(--sr));top:50%;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;gap:22px}
.camui button{pointer-events:auto;border:none;background:none;color:#fff;cursor:pointer;font:inherit}
.camui .shut{width:74px;height:74px;border-radius:50%;border:5px solid #fff;background:rgba(255,255,255,.18);box-shadow:0 2px 12px rgba(0,0,0,.4)}
.camui .shut:active{background:#fff}
.camui .rnd{width:46px;height:46px;border-radius:50%;background:rgba(0,0,0,.45);display:grid;place-items:center;font-size:20px}
.camui .thumb{width:46px;height:46px;border-radius:10px;overflow:hidden;border:2px solid #fff;background:#222}.camui .thumb img{width:100%;height:100%;object-fit:cover}
.camui .modes{display:flex;gap:16px;font-weight:700;font-size:14px;letter-spacing:.08em;background:rgba(0,0,0,.4);border-radius:20px;padding:6px 14px}.camui .modes button{opacity:.6}.camui .modes button.on{opacity:1;color:#ffd60a}
.camui .zoom{font-size:13px;font-weight:700;background:rgba(0,0,0,.45);border-radius:14px;padding:4px 10px}
.camflash{position:fixed;inset:0;background:#fff;z-index:13;pointer-events:none;animation:camFl .35s ease-out forwards}
@keyframes camFl{from{opacity:.95}to{opacity:0}}
body.ph-cam .hud>*:not(.camui):not(#touch):not(#toast){visibility:hidden}
body.ph-cam #mmWrap,body.ph-cam #phoneBtn,body.ph-cam #touch .tbtns{visibility:hidden}
/* the phone button in the corner: an app icon of its own, with the number of new things on it */
#phoneBtn{position:relative;width:44px;height:44px;border-radius:12px;padding:0;border:none;background:none;backdrop-filter:none;-webkit-backdrop-filter:none;overflow:visible}
#phoneBtn .pb-ic{position:absolute;inset:0;border-radius:12px;overflow:hidden;display:grid;place-items:center;background:linear-gradient(155deg,#ffe36e 0%,#f2b705 45%,#d98000 100%);box-shadow:0 4px 12px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.65),inset 0 -2px 0 rgba(0,0,0,.18);transition:transform .15s}
#phoneBtn .pb-ic::before{content:'';position:absolute;left:-30%;right:-30%;top:-70%;height:100%;border-radius:50%;background:linear-gradient(rgba(255,255,255,.5),rgba(255,255,255,0))}
#phoneBtn .pb-ic svg{position:relative;width:39px;height:39px;filter:drop-shadow(0 1.5px 1.5px rgba(0,0,0,.35))}
#phoneBtn:active .pb-ic{transform:scale(.9)}
#phoneBtn[aria-pressed="true"]{background:none}
#phoneBtn[aria-pressed="true"] .pb-ic{box-shadow:0 0 0 2px #0e1014,0 0 0 4px #fff,0 4px 12px rgba(0,0,0,.45)}
#phoneBtn .pb-n{position:absolute;right:-8px;top:-8px;min-width:21px;height:21px;padding:0 5px;box-sizing:border-box;border-radius:11px;background:#ff3b30;color:#fff;font:700 12px/17px -apple-system,'Segoe UI',Roboto,system-ui,sans-serif;text-align:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.45);z-index:2}
#phoneBtn .pb-n[hidden]{display:none}
#phoneBtn.bump .pb-ic{animation:pbBump .6s}
#phoneBtn.bump .pb-n{animation:pbPop .45s}
@keyframes pbBump{0%,100%{transform:none}25%{transform:scale(1.15) rotate(-8deg)}55%{transform:scale(.95) rotate(5deg)}80%{transform:rotate(-2deg)}}
@keyframes pbPop{0%{transform:scale(.3)}70%{transform:scale(1.25)}100%{transform:none}}
@media (max-height:420px){.iph-wrap{bottom:calc(6px + var(--sb))}}
/* rows: the whole row is the button; the words may take two lines */
.iph-li b{font-size:max(13.5px,4.1cqw)!important}.iph-li small{font-size:max(11.5px,3.4cqw)!important;opacity:.72!important}.iph-li .tx b,.iph-li .tx small{white-space:normal!important;overflow:visible!important;line-height:1.22!important}
.iph-li:has(>.fm-btn:not(.off)),.iph-li:has(>.sv-btn:not(.off)){cursor:pointer}.iph-li:has(>.fm-btn:not(.off)):active,.iph-li:has(>.sv-btn:not(.off)):active{background:rgba(120,120,128,.14)}
.fm-btn,.sv-btn{font-size:max(12px,3.5cqw)!important;padding:2.3cqw 3.6cqw!important}.nudge{animation:nudge .7s}@keyframes nudge{0%,100%{transform:none}25%{transform:scale(1.16)}50%{transform:scale(.96)}75%{transform:scale(1.1);box-shadow:0 0 0 5px rgba(47,212,124,.4)}}
.iph-note{font-size:max(12px,3.6cqw)}.iph-h{font-size:max(11.5px,3.4cqw);text-transform:none;letter-spacing:0;font-weight:700;opacity:.72}.iph-ic span{font-size:max(10.5px,3.1cqw)}
/* a word at the top of an app the first times you open it: what it is for */
.iph-tip{display:flex;gap:2.6cqw;align-items:center;margin:0 0 3.4cqw;padding:2.8cqw 3.2cqw;border-radius:3.6cqw;background:#e3f8ec;color:#0d3b22;font-size:max(12.5px,3.7cqw);line-height:1.3;font-weight:600;width:100%;box-sizing:border-box;text-align:left}.iph-tip i{flex:none;display:grid;place-items:center;width:6.6cqw;height:6.6cqw;border-radius:50%;background:#1f9d57;color:#fff;font-style:normal;font-weight:800}.iph-tip u{margin-left:auto;text-decoration:none;opacity:.5;font-size:5cqw;line-height:1}
/* your work now: on the home screen and in My Job */
.nw{display:block;position:relative;width:100%;box-sizing:border-box;text-align:left;border-radius:5cqw;padding:3.6cqw 4cqw 4cqw;background:linear-gradient(140deg,#16a35f,#0a5c37);color:#fff!important;box-shadow:0 1.4cqw 4cqw rgba(0,0,0,.28);overflow:hidden}.nw.hot{background:linear-gradient(140deg,#e2583f,#8f2415)}
.nw small{display:flex;justify-content:space-between;gap:2cqw;font-size:max(11.5px,3.4cqw);font-weight:700;opacity:.92}.nw b{display:block;font-size:max(16px,5.3cqw);line-height:1.18;font-weight:800;margin:1cqw 0 0;text-wrap:balance}
.nw .br{height:2cqw;border-radius:2cqw;background:rgba(255,255,255,.25);margin-top:2.6cqw;overflow:hidden}.nw .br i{display:block;height:100%;border-radius:2cqw;background:#fff}
.nw .gb{display:block;margin-top:3cqw;padding:3cqw;border-radius:3.2cqw;background:#fff;color:#0a5c37;text-align:center;font-weight:800;font-size:max(14px,4.3cqw);line-height:1}.nw.hot .gb{color:#8f2415}
.iph-home .nw{margin:0 0 3.4cqw}.iph-home .nw .gb{margin-top:2.6cqw;padding:2.6cqw}
@media (max-height:520px){.iph-home .iph-wid{gap:3cqw;margin-bottom:3cqw}.iph-home .iph-w{height:17cqw;padding:2.2cqw 3.4cqw;border-radius:4.4cqw}.iph-home .iph-w .ph-big{font-size:7cqw;font-weight:500}.iph-home .iph-w .mid:not(:nth-child(2)),.iph-home .iph-w small:last-child:not(:first-child){display:none}.iph-home .iph-w .mid{font-size:5.4cqw!important}.iph-home .iph-ask{margin:3cqw 0}
.iph-home .nw{padding:2.8cqw 3.4cqw 3cqw}.iph-home .nw .br{height:1.4cqw;margin-top:2cqw}.iph-home .nw .gb{margin-top:2.2cqw}}
.mj-3{display:grid;grid-template-columns:repeat(3,1fr);gap:2cqw;margin:0 0 4cqw}.mj-3 div{position:relative;background:#fff;border-radius:3.6cqw;padding:3cqw 1.6cqw 2.8cqw;text-align:center;font-size:max(11.5px,3.4cqw);line-height:1.2;font-weight:700;color:#1b1f24}.mj-3 i{display:grid;place-items:center;width:11cqw;height:11cqw;margin:0 auto 1.6cqw;border-radius:50%;background:#e3f8ec;color:#0f7a46}.mj-3 i svg{width:62%;height:62%}.mj-3 u{position:absolute;left:1.8cqw;top:1.4cqw;text-decoration:none;font-weight:800;opacity:.45}
.mj-t{display:flex;align-items:center;gap:3cqw;padding:2.8cqw 3.4cqw;border-bottom:1px solid rgba(0,0,0,.07);font-size:max(13.5px,4.1cqw);font-weight:600;line-height:1.2;color:#1b1f24}.mj-t:last-child{border:none}.mj-t i{flex:none;display:grid;place-items:center;width:6.4cqw;height:6.4cqw;border-radius:50%;border:.6cqw solid #c9ced6;box-sizing:border-box;color:#fff;font-style:normal;font-weight:800;font-size:3.6cqw}.mj-t.done{color:#7b838d}.mj-t.done i{background:#1f9d57;border-color:#1f9d57}.mj-t.now i{border-color:#1f9d57;box-shadow:inset 0 0 0 1cqw #fff,inset 0 0 0 4cqw #1f9d57}.mj-t span{flex:1}.mj-t em{font-style:normal;font-size:max(12px,3.5cqw);color:#0f7a46;font-weight:800;white-space:nowrap}
.mj-r{padding:3.4cqw}.mj-r b{display:block;font-size:max(15px,4.7cqw)}.mj-r small{display:block;font-size:max(11.5px,3.5cqw);opacity:.75;margin-top:.8cqw;line-height:1.28}.mj-r .br{height:2cqw;border-radius:2cqw;background:#e3e6ea;margin-top:2.4cqw;overflow:hidden}.mj-r .br i{display:block;height:100%;background:#1f9d57;border-radius:2cqw}
.mx-go{align-self:flex-start;margin-top:.6cqw;padding:2.4cqw 4cqw;border-radius:4cqw;background:#2fd47c;color:#08130c!important;font-weight:800;font-size:max(13px,3.9cqw)}
.st-row{display:flex;align-items:center;gap:3cqw;width:100%;box-sizing:border-box;padding:3cqw 3.4cqw;text-align:left;border-bottom:1px solid rgba(0,0,0,.07);min-height:13cqw}.st-row:last-child{border:none}.st-row i{flex:none;display:grid;place-items:center;width:9cqw;height:9cqw;border-radius:2.6cqw;color:#fff;font-style:normal;font-size:5cqw}.st-row span{flex:1;font-size:max(13.5px,4.1cqw);font-weight:600;line-height:1.2}.st-row span small{display:block;font-size:max(11.5px,3.4cqw);font-weight:500;opacity:.65;margin-top:.4cqw}.st-row u{text-decoration:none;opacity:.4;font-size:6cqw;line-height:1}
.st-sw{flex:none;width:12cqw;height:7.2cqw;border-radius:4cqw;background:#c9ced6;position:relative;transition:background .2s}.st-sw::after{content:'';position:absolute;left:.7cqw;top:.7cqw;width:5.8cqw;height:5.8cqw;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .2s}.st-sw.on{background:#2fb866}.st-sw.on::after{transform:translateX(4.8cqw)}
.hm-ban{background:linear-gradient(135deg,#f8e7d8,#f1cdb2);color:#5a2a14;border-radius:3.6cqw;padding:3cqw 3.4cqw;font-size:3.3cqw;margin:0 0 3cqw;line-height:1.38}.hm-ban b{display:block;font-size:4.2cqw;margin-bottom:.6cqw;color:#8e3b22}
.hm-cats{display:flex;gap:1.6cqw;overflow-x:auto;margin:0 0 3cqw;padding-bottom:.6cqw;scrollbar-width:none}.hm-cats::-webkit-scrollbar{display:none}
.hm-cats button,.hm-hs button{flex:none;padding:1.7cqw 3.2cqw;border-radius:5cqw;background:rgba(120,120,128,.14);font-size:3.3cqw;font-weight:600;color:#333}.hm-cats button.on,.hm-hs button.on{background:#b4532a;color:#fff}
.hm-grid{display:grid;grid-template-columns:1fr 1fr;gap:2.6cqw;margin-bottom:4cqw}
.hm-card{background:#fff;border-radius:3.6cqw;padding:2.2cqw;text-align:left;display:flex;flex-direction:column;gap:.8cqw;box-shadow:0 1px 3px rgba(0,0,0,.07);color:#111}
.hm-th{background:#f5efe8;border-radius:2.6cqw;display:flex;justify-content:center;align-items:center;aspect-ratio:1/.82;overflow:hidden}.hm-th i{display:block;flex:none}
.hm-card b{font-size:3.3cqw;font-weight:600;line-height:1.22;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:8cqw}
.hm-card .pr{font-size:3.7cqw;font-weight:800;color:#b4532a}.hm-card small{font-size:2.8cqw;opacity:.55}
.hm-big{background:#fff;border-radius:4cqw;display:flex;justify-content:center;align-items:center;padding:3cqw;margin:0 0 3cqw}.hm-big i{display:block}
.hm-name{font-size:5cqw;font-weight:700;margin:0 1cqw 1cqw}.hm-sz{font-size:3.3cqw;opacity:.6;margin:0 1cqw 3cqw}
.hm-rc{background:#fff;border-radius:3.6cqw;padding:1cqw 3.6cqw;margin:0 0 3cqw}.hm-rc div{display:flex;justify-content:space-between;gap:3cqw;font-size:3.5cqw;padding:2cqw 0;border-bottom:1px solid rgba(0,0,0,.07)}.hm-rc div:last-child{border-bottom:none}.hm-rc span{opacity:.6}.hm-rc .tot b{color:#b4532a;font-size:4cqw}
.hm-hs{display:flex;flex-wrap:wrap;gap:1.6cqw;margin:0 0 3cqw}
.hm-go{display:block;width:100%;padding:3.3cqw;border-radius:3.6cqw;background:#b4532a;color:#fff!important;font-size:4cqw;font-weight:700;text-align:center;margin:1cqw 0 3cqw}.hm-go.off{background:rgba(120,120,128,.22);color:#555!important}
.hm-ok{color:#1e8e3e!important}.hm-way{color:#b4532a!important}
`;

/* ---- icons (simple glyphs drawn here) */
const SV = (p, vb = '0 0 24 24') => `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICONS = {
  orders: ['linear-gradient(180deg,#d6479f,#7c1f5c)', '#fff', SV('<path d="M5 2.5h14v19l-2.4-1.6-2.3 1.6-2.3-1.6-2.3 1.6-2.3-1.6L5 21.5z" fill="#fff" stroke="none"/><path d="M8 7.5h8M8 11h8M8 14.5h5" stroke="#a02c78" stroke-width="1.7" stroke-linecap="round"/>')],
  pets: ['linear-gradient(180deg,#f2a65a,#a8541a)', '#fff', SV('<ellipse cx="12" cy="15.6" rx="5" ry="4.2" fill="#fff" stroke="none"/><ellipse cx="5.4" cy="11.2" rx="2" ry="2.7" fill="#fff" stroke="none"/><ellipse cx="9.4" cy="6.9" rx="2" ry="2.9" fill="#fff" stroke="none"/><ellipse cx="14.6" cy="6.9" rx="2" ry="2.9" fill="#fff" stroke="none"/><ellipse cx="18.6" cy="11.2" rx="2" ry="2.7" fill="#fff" stroke="none"/>')],
  daily: ['linear-gradient(180deg,#ffc93c,#e5860a)', '#fff', SV('<rect x="3.2" y="10" width="17.6" height="11" rx="1.6" fill="#fff" stroke="none"/><rect x="2" y="6.6" width="20" height="4.4" rx="1.3" fill="#fff" stroke="none"/><path d="M12 6.6V21" stroke="#d6402b" stroke-width="2.6"/><path d="M12 6.4C8 6.6 6 4.8 7.2 3.2 8.6 1.6 11.4 3.4 12 6.4 12.6 3.4 15.4 1.6 16.8 3.2 18 4.8 16 6.6 12 6.4z" fill="none" stroke="#d6402b" stroke-width="1.8"/>')],
  services: ['linear-gradient(180deg,#1fc7b8,#0c7f77)', '#fff', SV('<circle cx="8" cy="7.2" r="3.4" fill="#fff" stroke="none"/><path d="M1.8 20c0-4.4 2.6-7 6.2-7s6.2 2.6 6.2 7z" fill="#fff" stroke="none"/><path d="M19.6 3v9" stroke="#ffe08a" stroke-width="1.9" stroke-linecap="round"/><path d="M17.2 12h4.8l1 7.6h-6.8z" fill="#ffe08a" stroke="none"/>')],
  prin: ['linear-gradient(180deg,#2b4688,#101d3d)', '#f0cf7c', SV('<path d="M12 2l2.6 5 5.4.8-4 3.8 1 5.4-5-2.6-5 2.6 1-5.4-4-3.8 5.4-.8z" fill="#f0cf7c"/><rect x="5" y="19" width="14" height="2.4" rx="1.2" fill="#f0cf7c"/>')],
  school: ['linear-gradient(180deg,#ffb84d,#e0701a)', '#fff', SV('<path d="M12 5 1.5 10 12 15l10.5-5z" fill="#fff"/><path d="M6 13v4c2 2 10 2 12 0v-4l-6 3z" fill="#fff" opacity=".85"/><path d="M21 11v6" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>')],
  mega: ['linear-gradient(180deg,#d9a531,#7a4a00)', '#fff', SV('<path d="M5 20V6l8-3v17M13 9l6 2v9M3 20h18" stroke="#fff"/><path d="M8 8.500h2M8 12h2M8 15.500h2M15.500 13.500h1.500M15.500 16.500h1.500" stroke="#ffe9a8"/>')],
  storejob: ['linear-gradient(180deg,#2f7558,#163a2b)', '#fff', SV('<path d="M6 11V8a2.500 2.500 0 0 1 2.500-2.500h7A2.500 2.500 0 0 1 18 8v3" stroke="#fff" stroke-width="1.8"/><path d="M3.500 12.500a2 2 0 0 1 4 0V14h9v-1.500a2 2 0 0 1 4 0V18h-17z" stroke="#fff" stroke-width="1.8"/><path d="M6 18v2M18 18v2" stroke="#ffd54a" stroke-width="2"/>')],  civiljob: ['linear-gradient(180deg,#1f8a5a,#0d4a2d)', '#fff', SV('<path d="M3 9.500L12 4l9 5.500z" fill="#fff"/><path d="M5.500 11.500v6M10 11.500v6M14 11.500v6M18.500 11.500v6" stroke="#fff" stroke-width="2"/><path d="M3 20h18" stroke="#ffd54a" stroke-width="2.200"/>')],
  hoteljob: ['linear-gradient(180deg,#a8394d,#5c1523)', '#fff', SV('<path d="M5 20.5V5.500L12 3l7 2.500v15M2.5 20.5h19" stroke="#fff" stroke-width="1.8"/><path d="M8.5 8.500h2M13.500 8.500h2M8.500 12h2M13.500 12h2" stroke="#ffd54a" stroke-width="2"/><path d="M10 20.500v-4.500h4v4.500" stroke="#fff" stroke-width="1.8"/>')],
  officejob: ['linear-gradient(180deg,#56798a,#22363f)', '#fff', SV('<rect x="3.500" y="5" width="17" height="10.500" rx="1.500" stroke="#fff" stroke-width="1.8"/><path d="M2.500 19h19M7 9h5M7 12h8" stroke="#fff" stroke-width="1.8"/>')],
  hospitaljob: ['linear-gradient(180deg,#2f9a74,#0b4f3a)', '#fff', SV('<rect x="3.500" y="3.500" width="17" height="17" rx="4" stroke="#fff" stroke-width="1.8"/><path d="M12 7.500v9M7.500 12h9" stroke="#fff" stroke-width="3"/>')],
  footballjob: ['linear-gradient(180deg,#2f9a5f,#0a5a32)', '#fff', SV('<circle cx="12" cy="12" r="8.700" stroke="#fff" stroke-width="1.7"/><path d="m12 8.300 3.500 2.500-1.300 4.100H9.800L8.500 10.800z" fill="#fff" stroke="#fff" stroke-width="1" stroke-linejoin="round"/><path d="M12 8.300V3.500M15.500 10.800l4.600-1.500M14.200 14.900l2.900 4M9.800 14.900l-2.900 4M8.500 10.800 3.900 9.300" stroke="#fff" stroke-width="1.5"/>')],
  bouncerjob: ['linear-gradient(180deg,#4d5478,#1d2033)', '#fff', SV('<path d="M12 3 4.500 6v5.500c0 4.700 3.100 7.900 7.500 9.500 4.400-1.600 7.500-4.800 7.500-9.500V6z" stroke="#fff" stroke-width="1.8"/><path d="M7.500 10.500h3.600v1.500a1.800 1.800 0 0 1-3.600 0zM12.900 10.500h3.600v1.500a1.800 1.800 0 0 1-3.600 0zM11.100 11h1.800" fill="#ffd54a" stroke="#ffd54a" stroke-width="1.2"/>')],
  nannyjob: ['linear-gradient(180deg,#4a9cc0,#1d4f69)', '#fff', SV('<path d="M15.500 3 11 13" stroke="#fff" stroke-width="2"/><path d="M7.500 12.200l6.600 3-2.400 6.300H4.200c2-2.600 2.700-5.600 3.300-9.300z" fill="#ffd54a" stroke="#ffd54a" stroke-width="1.2"/><path d="M8 21l1.300-4M11 21l.9-2.600" stroke="#8a5a12" stroke-width="1.2"/><path d="M18.500 12.500v4M16.500 14.500h4" stroke="#fff" stroke-width="1.6"/>')],
  teachjob: ['linear-gradient(180deg,#4f9a74,#22553b)', '#fff', SV('<rect x="3" y="4" width="18" height="11.500" rx="1.500" stroke="#fff" stroke-width="1.800"/><path d="M6.500 12l2.300-5 2.300 5M7.400 10.300h2.900M13.500 8h4M13.500 11h3" stroke="#ffd54a" stroke-width="1.600"/><path d="M8 20.500l2-5M16 20.500l-2-5" stroke="#fff" stroke-width="1.800"/>')],
  guardjob: ['linear-gradient(180deg,#6f8452,#2c3a1c)', '#fff', SV('<path d="M12 3 4.500 6v5.500c0 4.700 3.100 7.900 7.500 9.500 4.400-1.600 7.500-4.800 7.500-9.500V6z" stroke="#fff" stroke-width="1.8"/><path d="m12 7.500 1.300 2.800 3 .4-2.200 2.100.6 3-2.700-1.500-2.700 1.500.6-3-2.200-2.100 3-.4z" fill="#ffd54a" stroke="#ffd54a" stroke-width="1"/>')],
  bankjob: ['linear-gradient(180deg,#2f7fd6,#0f3f7d)', '#fff', SV('<path d="M4 20V11M20 20V11M2.5 20.5h19M3 10.5 12 5l9 5.5z" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12.6" r="1.9" fill="#ffd54a" stroke="none"/><path d="M8.6 20c.2-3 1.5-4.4 3.4-4.4s3.2 1.4 3.4 4.4z" fill="#ffd54a" stroke="none"/>')],
  ranks: ['linear-gradient(180deg,#8a5cf6,#4c1d95)', '#fff', SV('<circle cx="12" cy="6" r="3" fill="#ffd54a" stroke="none"/><path d="M12 9v4M5 17v-4h14v4" stroke="#fff"/><circle cx="5" cy="18.5" r="2.4" fill="#fff" stroke="none"/><circle cx="12" cy="18.5" r="2.4" fill="#fff" stroke="none"/><circle cx="19" cy="18.5" r="2.4" fill="#fff" stroke="none"/><path d="M12 13v4"/>')],
  cars: ['linear-gradient(180deg,#3aa0ff,#0b4fa8)', '#fff', SV('<path d="M3 16v-3.2l2-.8 2-4.5A2 2 0 0 1 8.8 6h6.4A2 2 0 0 1 17 7.5l2 4.5 2 .8V16z" fill="#fff" stroke="#fff"/><circle cx="7.5" cy="16.5" r="2.2" fill="#0b4fa8"/><circle cx="16.5" cy="16.5" r="2.2" fill="#0b4fa8"/>')],
  rich: ['linear-gradient(180deg,#3a2a08,#120c02)', '#ffd54a', SV('<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-1.8 10.5H4.8z" fill="#ffd54a" stroke="#ffd54a"/>')],
  phone: ['linear-gradient(180deg,#5cf27a,#21c04a)', '#fff', SV('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" fill="#fff" stroke="none"/>')],
  msg: ['linear-gradient(180deg,#67f07f,#2bc24c)', '#fff', SV('<path d="M12 3C6.5 3 2 6.6 2 11c0 2.5 1.4 4.7 3.6 6.2L4.8 21l4.2-2.2c.9.2 1.9.3 3 .3 5.5 0 10-3.6 10-8.1S17.5 3 12 3z" fill="#fff" stroke="none"/>')],
  gist: ['linear-gradient(45deg,#feda75,#fa7e1e 30%,#d62976 60%,#962fbf 85%,#4f5bd5)', '#fff', SV('<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M15.5 9.5a4 4 0 1 0 .5 3.5h-3.5"/><circle cx="17.5" cy="6.5" r="1" fill="#fff"/>')],
  camera: ['linear-gradient(180deg,#e9e9ee,#9a9aa2)', '#2a2a2e', SV('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" fill="#2a2a2e" stroke="none"/><circle cx="12" cy="13.5" r="4" fill="#cfcfd6" stroke="#2a2a2e" stroke-width="1.5"/><circle cx="12" cy="13.5" r="2" fill="#2a2a2e" stroke="none"/>')],
  photos: ['#fff', '#000', SV('<g stroke="none"><ellipse cx="12" cy="6.2" rx="2.4" ry="4" fill="#fbbc05"/><ellipse cx="12" cy="17.8" rx="2.4" ry="4" fill="#4285f4"/><ellipse cx="6.2" cy="12" rx="4" ry="2.4" fill="#34a853"/><ellipse cx="17.8" cy="12" rx="4" ry="2.4" fill="#ea4335"/><ellipse cx="7.9" cy="7.9" rx="2.4" ry="4" transform="rotate(-45 7.9 7.9)" fill="#a8d64a" opacity=".9"/><ellipse cx="16.1" cy="16.1" rx="2.4" ry="4" transform="rotate(-45 16.1 16.1)" fill="#9b59f5" opacity=".9"/><ellipse cx="16.1" cy="7.9" rx="2.4" ry="4" transform="rotate(45 16.1 7.9)" fill="#ff8a1c" opacity=".9"/><ellipse cx="7.9" cy="16.1" rx="2.4" ry="4" transform="rotate(45 7.9 16.1)" fill="#21c3d6" opacity=".9"/></g>')],
  ride: ['linear-gradient(180deg,#ffd23f,#f2b705)', '#0e1014', SV('<path d="M5 11l1.6-4.2A2 2 0 0 1 8.5 5.5h7a2 2 0 0 1 1.9 1.3L19 11" stroke="#0e1014"/><rect x="3" y="11" width="18" height="6" rx="2" fill="#0e1014" stroke="none"/><circle cx="7.5" cy="17.5" r="1.8" fill="#0e1014" stroke="#f2b705" stroke-width="1.2"/><circle cx="16.5" cy="17.5" r="1.8" fill="#0e1014" stroke="#f2b705" stroke-width="1.2"/>')],
  work: ['linear-gradient(180deg,#1fcf8a,#0f9b58)', '#fff', SV('<path d="M3.5 8.5 12 4l8.5 4.5v7L12 20l-8.5-4.5z" fill="rgba(255,255,255,.18)"/><path d="M3.5 8.5 12 13l8.5-4.5M12 13v7M7.8 6.2l8.5 4.6"/>')],
  maps: ['linear-gradient(180deg,#e8f5e9,#c9e7c4)', '#2a2a2e', SV('<path d="M2 18 9 4l4 8 3-5 6 11" stroke="#fff" stroke-width="3.2"/><path d="M2 18 9 4l4 8 3-5 6 11" stroke="#f5b400" stroke-width="1.6"/><circle cx="15.5" cy="8.5" r="3.6" fill="#ff3b30" stroke="#fff" stroke-width="1.4"/><circle cx="15.5" cy="8.5" r="1.2" fill="#fff" stroke="none"/>')],
  wallet: ['linear-gradient(180deg,#2b2b30,#0c0c0e)', '#fff', SV('<rect x="3" y="5" width="18" height="5" rx="1.5" fill="#ff9500" stroke="none"/><rect x="3" y="8" width="18" height="5" rx="1.5" fill="#30d158" stroke="none"/><rect x="3" y="11" width="18" height="8" rx="2" fill="#0a84ff" stroke="none"/><path d="M15 15h3" stroke="#fff"/>')],
  weather: ['linear-gradient(180deg,#4facfe,#1e6fd9)', '#fff', SV('<circle cx="9" cy="9" r="3.5" fill="#ffd60a" stroke="none"/><path d="M8 19h9a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.5A2.8 2.8 0 0 0 8 19z" fill="#fff" stroke="none"/>')],
  settings: ['linear-gradient(180deg,#a2a2a8,#6e6e75)', '#fff', SV('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>')],
  hustle: ['linear-gradient(180deg,#ff9f43,#e8590c)', '#fff', SV('<rect x="3.5" y="8" width="17" height="11.5" rx="2" fill="rgba(255,255,255,.18)"/><path d="M9 8V6.2A1.7 1.7 0 0 1 10.7 4.5h2.6A1.7 1.7 0 0 1 15 6.2V8M3.5 13h17"/><path d="M12 12v2.4" stroke-width="2.4"/>')],
  farm: ['linear-gradient(180deg,#8fd14f,#3e8e1f)', '#fff', SV('<path d="M3 20h18" stroke="#fff"/><path d="M12 20V9" stroke="#fff" stroke-width="2.2"/><path d="M12 13c-3.5 0-5.5-2.2-5.5-5.5 3.3 0 5.5 2 5.5 5.5zM12 11c0-3.6 2.2-6 6-6 0 3.8-2.4 6-6 6z" fill="#fff" stroke="none"/>')],
  tokunbo: ['linear-gradient(180deg,#3fae6e,#14663a)', '#fff', SV('<path d="M4 11.2V5.6A1.6 1.6 0 0 1 5.6 4h5.6l8.6 8.6a1.6 1.6 0 0 1 0 2.3l-4.9 4.9a1.6 1.6 0 0 1-2.3 0z" fill="rgba(255,255,255,.18)" stroke-width="2"/><circle cx="8.3" cy="8.3" r="1.5" fill="#fff" stroke="none"/><path d="M10.6 13.8l3.6-3.6M12.8 16l3.6-3.6" stroke-width="1.6"/>')],
  home: ['linear-gradient(180deg,#d9825c,#9a4322)', '#fff', SV('<path d="M3.5 11 12 4.2l8.5 6.8" stroke-width="2.2"/><path d="M5.5 10v9.5h13V10" fill="rgba(255,255,255,.16)"/><path d="M7.6 17.6v-2.4a1.3 1.3 0 0 1 2.6 0v.4h3.6v-.4a1.3 1.3 0 0 1 2.6 0v2.4z" fill="#fff" stroke="none"/><path d="M9.4 14.6v-1.3a1 1 0 0 1 1-1h3.2a1 1 0 0 1 1 1v1.3" stroke-width="1.5"/>')],
  politics: ['linear-gradient(180deg,#1f7a3f,#0d4a24)', '#fff', SV('<path d="M4 10h16M6 10v7M10 10v7M14 10v7M18 10v7M3 19h18M12 3 3 8h18z" stroke="rgba(255,255,255,.95)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>')],
  laptop: ['linear-gradient(180deg,#3a3f4b,#15171c)', '#9fe3ff', SV('<rect x="3" y="5" width="18" height="11" rx="1.5" fill="rgba(255,255,255,.12)" stroke="rgba(255,255,255,.9)" stroke-width="1.6"/><path d="M2 19h20" stroke="rgba(255,255,255,.9)" stroke-width="1.8" stroke-linecap="round"/><path d="M7 9l2 1.5L7 12M11 12h4" stroke="#9fe3ff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>')],
  rent: ['linear-gradient(180deg,#f5c242,#c98a0a)', '#2a1d05', SV('<rect x="4" y="9" width="16" height="11" rx="1.5" fill="rgba(42,29,5,.18)"/><path d="M3 10 12 3.5 21 10"/><path d="M8 20v-5.5h4V20" fill="#2a1d05" stroke="none"/><circle cx="15.5" cy="14.5" r="1.6" fill="#2a1d05" stroke="none"/>')],
  love: ['linear-gradient(180deg,#ff7aa8,#d6336c)', '#fff', SV('<path d="M12 20.5s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.9a4.3 4.3 0 0 1 7.5 2.6c0 5.4-7.5 10-7.5 10z" fill="rgba(255,255,255,.9)" stroke="none"/>')],
  cbn: ['linear-gradient(180deg,#14804f,#073d27)', '#f3d27a', SV('<path d="M3 9.5 12 4l9 5.5z" fill="#f3d27a" stroke="#f3d27a" stroke-width="1.2"/><path d="M5.5 11.5v6M9.8 11.5v6M14.2 11.5v6M18.5 11.5v6" stroke="#fff" stroke-width="2"/><path d="M3.5 20h17" stroke="#f3d27a" stroke-width="2"/>')],
  sos: ['linear-gradient(180deg,#ff5e57,#d0021b)', '#fff', SV('<path d="M12 2.5 4 5.5v6c0 5 3.4 8.8 8 10 4.6-1.2 8-5 8-10v-6z" fill="rgba(255,255,255,.18)"/><path d="M12 7.5v5M9.5 10h5"/><text x="12" y="19" text-anchor="middle" font-size="5.4" font-weight="800" fill="#fff" stroke="none" font-family="Arial">112</text>')],
};
const icon = k => { const [bg, fg, svg] = ICONS[k]; const d = document.createElement('div'); d.className = 'iph-ico'; d.style.background = bg; d.style.color = fg; d.innerHTML = svg; return d; };
// the corner button: a little phone with the Lagos dusk on its screen and a few apps, tilted like it is in your hand
const PB_SVG = `<svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="pbS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26195c"/><stop offset=".55" stop-color="#b3457c"/><stop offset="1" stop-color="#ffb35c"/></linearGradient></defs>
<g transform="rotate(-9 16 16)"><rect x="8.6" y="2.4" width="14.8" height="27.2" rx="3.9" fill="#121318"/><rect x="9.9" y="3.7" width="12.2" height="24.6" rx="2.8" fill="url(#pbS)"/>
<rect x="14" y="4.7" width="4" height="1.5" rx=".75" fill="#000"/>
<g><rect x="11.2" y="8.6" width="2.5" height="2.5" rx=".7" fill="#34c759"/><rect x="14.75" y="8.6" width="2.5" height="2.5" rx=".7" fill="#0a84ff"/><rect x="18.3" y="8.6" width="2.5" height="2.5" rx=".7" fill="#ffd60a"/>
<rect x="11.2" y="12.3" width="2.5" height="2.5" rx=".7" fill="#ff375f"/><rect x="14.75" y="12.3" width="2.5" height="2.5" rx=".7" fill="#ff9f0a"/><rect x="18.3" y="12.3" width="2.5" height="2.5" rx=".7" fill="#fff"/></g>
<path d="M9.9 24.6v-3.4h1.6v-2.2h1.4v3h1.2v-4.2h1.5v4.6h1.3v-2.4h1.5v1.5h1.2v-3.2h1.3v3.6h1.2v3.7z" fill="#2a1638"/><rect x="13.7" y="26.4" width="4.6" height=".8" rx=".4" fill="#fff" opacity=".85"/></g></svg>`;
const SB_ICON = {
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.2 2.8 11a1 1 0 0 0 1.3 1.5l.9-.8V20a1 1 0 0 0 1 1h4v-5.5h4V21h4a1 1 0 0 0 1-1v-8.3l.9.8a1 1 0 0 0 1.3-1.5z"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
};

/* ---- the Lagos wallpaper: dusk over the city, the bridge and the lagoon (drawn here) */
const WALL_SVG = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 650' preserveAspectRatio='xMidYMax slice'><defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#1b1145'/><stop offset='.45' stop-color='#7a2f73'/><stop offset='.72' stop-color='#ec7a3c'/><stop offset='.86' stop-color='#ffc46b'/></linearGradient><linearGradient id='w' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#c86a4a'/><stop offset='1' stop-color='#2a1840'/></linearGradient></defs><rect width='300' height='650' fill='url(#s)'/><circle cx='205' cy='470' r='34' fill='#ffd27a' opacity='.9'/><g fill='#2a1638' opacity='.95'><rect x='8' y='420' width='26' height='140'/><rect x='38' y='380' width='20' height='180'/><rect x='62' y='440' width='30' height='120'/><rect x='96' y='350' width='18' height='210'/><rect x='118' y='400' width='34' height='160'/><rect x='156' y='455' width='22' height='105'/><rect x='228' y='410' width='24' height='150'/><rect x='256' y='372' width='20' height='188'/><rect x='278' y='430' width='22' height='130'/><path d='M100 350l5-14 5 14z'/></g><g fill='#ffd98a' opacity='.55'><rect x='42' y='392' width='3' height='3'/><rect x='50' y='410' width='3' height='3'/><rect x='100' y='370' width='3' height='3'/><rect x='106' y='395' width='3' height='3'/><rect x='124' y='420' width='3' height='3'/><rect x='140' y='440' width='3' height='3'/><rect x='260' y='392' width='3' height='3'/><rect x='266' y='420' width='3' height='3'/></g><path d='M0 540 Q75 505 150 540 T300 540' stroke='#1a0f2c' stroke-width='5' fill='none'/><g stroke='#1a0f2c' stroke-width='3'><line x1='37' y1='528' x2='37' y2='560'/><line x1='112' y1='526' x2='112' y2='560'/><line x1='188' y1='526' x2='188' y2='560'/><line x1='262' y1='528' x2='262' y2='560'/></g><rect y='558' width='300' height='92' fill='url(#w)'/><g stroke='#ffd27a' stroke-width='2' opacity='.5'><line x1='180' y1='572' x2='230' y2='572'/><line x1='190' y1='590' x2='222' y2='590'/><line x1='198' y1='608' x2='214' y2='608'/></g></svg>`;
const WALLS = [
  { n: 'Lagos dusk', css: `url("data:image/svg+xml,${encodeURIComponent(WALL_SVG)}")` },
  { n: 'Green white green', css: 'linear-gradient(90deg,#0b8a4f 0 33%,#f4f1e8 33% 67%,#0b8a4f 67%)' },
  { n: 'Danfo yellow', css: 'radial-gradient(120% 70% at 30% 20%,#ffe27a,#f2b705 45%,#b07d00)' },
  { n: 'Midnight', css: 'radial-gradient(90% 60% at 70% 20%,#3b4cca,transparent 60%),radial-gradient(80% 60% at 20% 80%,#a1287a,transparent 60%),#07070d' },
];

/* ---- the people of Lagos online */
const FOLK = [
  { h: 'lagos_traffic', n: 'Lagos Traffic', c: '#e74c3c', e: '🚦', v: 1 }, { h: 'mushin_gist', n: 'Mushin Gist', c: '#8e44ad', e: '🗞️', v: 1 },
  { h: 'mamaput_joy', n: 'Mama Put Joy', c: '#e67e22', e: '🍲' }, { h: 'tunde_wey_dey', n: 'Tunde', c: '#2980b9', e: '😎' },
  { h: 'ada_lagos_babe', n: 'Adaeze', c: '#d35486', e: '💅' }, { h: 'danfo_sege', n: 'Sege Danfo', c: '#c9a10a', e: '🚐' },
  { h: 'idi_oro_boys', n: 'Idi-Oro Boys', c: '#16a085', e: '⚽' }, { h: 'nepa_watch', n: 'NEPA Watch', c: '#34495e', e: '💡' },
  { h: 'ladipo_parts', n: 'Ladipo Spare Parts', c: '#7f8c8d', e: '🔧' }, { h: 'eko_grand', n: 'Eko Grand Hotel', c: '#6b1f2a', e: '🏨', v: 1 },
  { h: 'owambe_queen', n: 'Owambe Queen', c: '#c0392b', e: '👑' }, { h: 'pastor_dele', n: 'Pastor Dele', c: '#2c3e50', e: '🙏' },
  { h: 'chidi_phones', n: 'Chidi Phones', c: '#27ae60', e: '📱' }, { h: 'area_fada', n: 'Area Fada', c: '#5d4037', e: '💪' },
  { h: 'nurse_bisi', n: 'Nurse Bisi', c: '#3498db', e: '🩺' }, { h: 'mushin_police', n: 'Mushin Police', c: '#1a3a6b', e: '👮', v: 1 },
  { h: 'dj_kunle', n: 'DJ Kunle', c: '#9b59b6', e: '🎧' }, { h: 'aunty_kemi', n: 'Aunty Kemi', c: '#e91e63', e: '🛍️' },
];
const who = h => FOLK.find(f => f.h === h) || FOLK[0];
const POSTS = {
  traffic: [['lagos_traffic', 'Hold-up for {road} no be here o 😩 Na one hour I don stand for one place'], ['danfo_sege', 'Agbero don block {road} again. Find another way!'], ['tunde_wey_dey', 'Okada men for {road} dey ride like say dem get two lives 😂'], ['lagos_traffic', '{road}: moving small small. {area} side clear.']],
  food: [['mamaput_joy', 'Jollof dey my side today with plenty meat 🍛 Come {market} before e finish!', '🍛', 'JOLLOF TODAY'], ['mamaput_joy', 'Amala, ewedu and gbegiri. ₦4,500 only. Na {area} we dey 🥣', '🥣'], ['tunde_wey_dey', 'Who wan chop suya tonight? {area} suya man na correct person 🔥', '🍢']],
  market: [['aunty_kemi', 'Tomato price for {market} don go up again 😤 ₦{n} for one basket!', '🍅', '₦{n}?!'], ['mushin_gist', '{market} full today. Pickpocket dey o, hold your phone well 👀'], ['aunty_kemi', 'Fresh pepper don land for {market}. Come buy before evening 🌶️', '🌶️']],
  vibes: [['tunde_wey_dey', 'Mushin to the world 🌍'], ['pastor_dele', 'No matter wetin happen today, God dey run Lagos 🙏'], ['ada_lagos_babe', 'Who sabi better hair salon for {area}? 💇🏾‍♀️'], ['idi_oro_boys', 'Football for {area} field 5pm. Bring your boot ⚽', '⚽', 'MATCH 5PM'], ['area_fada', 'Respect yourself for {area}. Na we get this side 💪'], ['chidi_phones', 'New phones don land! iPhone, Samsung, Tecno. {market} shop 12 📱', '📱', 'NEW STOCK']],
  nepa: [['nepa_watch', 'NEPA don take light for {area} again 😤'], ['nepa_watch', 'Light don come for {area}!!! UP NEPA 🙌', '💡'], ['tunde_wey_dey', 'Gen noise full {area}. Person no fit sleep 🔊']],
  rain: [['mushin_gist', 'Rain don start for {area} ☔ Everybody don run enter shade', '🌧️'], ['lagos_traffic', 'Flood don cover part of {road}. Drive slow abeg 🌊']],
  sun: [['ada_lagos_babe', 'Sun dey hot like oven for Lagos today 🥵'], ['mamaput_joy', 'Cold zobo dey my side ₦1,000. This heat no be joke 🥤', '🥤']],
  night: [['dj_kunle', 'Tonight na tonight!! Club dey burst for {area} 🔥🎧', '🎧', 'TONIGHT'], ['owambe_queen', 'Owambe for {area} this night. Aso ebi na gold 👑', '👑'], ['tunde_wey_dey', 'Lagos no dey sleep. {road} still busy for this night 🌃']],
  hotel: [['eko_grand', 'Eko Grand Hotel, Ikeja GRA ⭐⭐⭐⭐⭐ Rooms from ₦250,000, suites up to the Presidential. Pool, golf, The Cellar wine bar and VELVET club 🏨', '🏨', 'BOOK NOW']],
  police: [['mushin_police', 'Report crime: call 112. We dey for you 👮'], ['lagos_traffic', 'Police checkpoint for {road}. Carry your papers 📄']],
};
const EVENTS = {
  police: [['lagos_traffic', 'Police van dey rush go {place} 🚨 Wetin happen?'], ['mushin_gist', 'Siren full {area} now now 🚔']],
  hero: [['mushin_gist', 'Somebody chase agberos wey dey rob one Baba for {place} 💪 Na real hero be that!'], ['tunde_wey_dey', 'Omo! One guy fight 4 agberos for {place} and give Baba him money back 🙌'], ['ada_lagos_babe', 'Good people still dey Lagos o. {place} today 🙏']],
  fight: [['mushin_gist', 'Fight don start for {place}! People dey gather 😳'], ['tunde_wey_dey', 'Who be this guy wey dey fight for {place}? 😂']],
  shots: [['mushin_gist', 'Gunshot for {place}!! Everybody take cover 😱'], ['ada_lagos_babe', 'I hear gbosa gbosa for {area} just now. Una dey alright?']],
  explosion: [['lagos_traffic', 'Motor don burst for {place}!! 🔥🔥 Avoid that road', '🔥', 'FIRE!'], ['mushin_gist', 'Fire for {place}! Call fire service! 🚒']],
  arrest: [['mushin_gist', 'Police don carry one guy for {place} 😂 E dey shout say na mistake'], ['mushin_police', 'One suspect don dey our custody. Crime no pay 👮']],
  wanted: [['mushin_police', 'We dey find one suspect for {area}. If you see am, call 112.'], ['mushin_gist', 'Police dey find person for {area} o. Wetin e do? 👀']],
  crash: [['lagos_traffic', 'Accident for {place} 😢 Drive with care'], ['danfo_sege', 'See as somebody jam motor for {place} 🤦🏾']],
  farm: [['mushin_gist', 'New farmer for Oya Farm Settlement! Maize, cassava, cow and fowl 🚜🌽', '🚜', 'NEW FARMER'], ['mamaput_joy', 'Fresh food from Mushin farm dey come! Support our farmers 🙌🏾']],
  harvest: [['mushin_gist', 'Farmers for Oya Farm Settlement don harvest {what} today 🌽 Market go full!'], ['aunty_kemi', 'Fresh {what} from the farm. Price go come down small 😄']],
  market: [['aunty_kemi', 'Farm people bring fresh goods come {place} today 🧺 Correct!'], ['mamaput_joy', 'I don buy fresh tomato from the farm guy for {place} 🍅']],
  carbuy: [['ladipo_parts', 'Congrats to our customer wey buy new whip today 🚗🔥 Come Ladipo for parts!', '🚗', 'NEW WHIP']],
};
const CMTS = ['😂😂😂', 'Na wa o', 'E choke!', 'Lagos no dey carry last', 'Omo!', 'True talk 💯', 'Where exactly?', 'God abeg 🙏', 'Make una dey careful o', 'I dey there now!', 'This one na cruise 😂', 'Sharp!', 'Who get am?', 'Wahala be like bicycle 🚲'];
const MYCMTS = ['Fine pic 🔥', 'Correct guy!', 'Where this place?', 'You too much 😂', 'Mushin to the world!', 'Omo this one sweet', 'Send me this pic', 'Who snap you?', 'Big man ting 💯', 'Na here I dey every day 😂', 'Lagos life 🌍', 'Clean!'];
const CARDBG = ['linear-gradient(135deg,#ff9a44,#fc6076)', 'linear-gradient(135deg,#43e97b,#38f9d7)', 'linear-gradient(135deg,#667eea,#764ba2)', 'linear-gradient(135deg,#f7971e,#ffd200)', 'linear-gradient(135deg,#f953c6,#b91d73)', 'linear-gradient(135deg,#00c6ff,#0072ff)', 'linear-gradient(135deg,#c31432,#240b36)'];

/* ---- contacts and what they say on the phone */
const CONTACTS = [
  { id: 'mama', n: 'Mama', c: '#e91e63', e: '👩🏾', num: '0803 555 0101', lines: [['Hello my pikin! You don chop today?', 'Make you no forget to buy bread when you dey come house.', 'God go keep you. Bye bye.'], ['Ah! Na you? I dey market now.', 'Abeg take care of yourself for that Mushin. Bye.']] },
  { id: 'chidi', n: 'Chidi (Paddy)', c: '#27ae60', e: '🧑🏾', num: '0806 555 0123', lines: [['Guy! Wetin dey sup?', 'Tonight we dey go club, you dey inside?', 'Oya na, holla me later.'], ['Bros, I dey shop. Customer full ground.', 'Call me back later abeg.']] },
  { id: 'shege', n: 'Oga Shege', c: '#3e2723', e: '🕶️', num: '0909 555 0666', den: true, lines: [['Who be this?', '...', 'Ehen. If you need anything, come my corner for market. No talk too much for phone.']] },
  { id: 'ride', n: 'Naija Ride Help', c: '#f2b705', e: '🚕', num: '0700 OYA RIDE', lines: [['Welcome to Naija Ride. Your ride, our pride.', 'To book ride, open the Naija Ride app for your phone.', 'Thank you for choosing Naija Ride.']] },
  { id: 'hotel', n: 'Eko Grand Hotel', c: '#6b1f2a', e: '🏨', num: '0201 555 0200', place: 'Eko Grand Hotel', lines: [['Eko Grand Hotel, Ikeja GRA, good day. How may we help you?', 'Rooms from ₦250,000 and suites up to ₦30,000,000. Pool, golf, spa, wine bar and VELVET club. Come to reception make we book you.', 'Thank you for calling Eko Grand.']] },
  { id: 'mech', n: 'Baba Ladipo (Mechanic)', c: '#795548', e: '🔧', num: '0805 555 0177', lines: [['Hello, Baba Ladipo here.', 'If your motor spoil, bring am come Ladipo. I go fix am sharp sharp.', 'Ok bye bye.']] },
  { id: 'police', n: 'Police Emergency', c: '#1a3a6b', e: '👮', num: '112', police: true },
];

const pick = a => a[Math.floor(Math.random() * a.length)];
const rr = (a, b) => a + Math.random() * (b - a);
const ago = t => { const s = (Date.now() - t) / 1000; return s < 60 ? 'now' : s < 3600 ? Math.floor(s / 60) + 'm' : s < 86400 ? Math.floor(s / 3600) + 'h' : Math.floor(s / 86400) + 'd'; };
function h(tag, cls, ...kids) { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) { if (k == null || k === false) continue; e.append(k instanceof Node ? k : String(k)); } return e; }
function btn(cls, kids, fn, label) { const b = h('button', cls); b.type = 'button'; if (label) b.setAttribute('aria-label', label); [].concat(kids).forEach(k => k != null && b.append(k instanceof Node ? k : String(k))); if (fn) b.addEventListener('click', e => { e.stopPropagation(); fn(e); }); return b; }
function av(p, size) { const a = h('div', 'iph-av'); a.style.background = p.c; a.textContent = p.e || (p.n || '?')[0]; if (size) { a.style.width = a.style.height = size; } return a; }

export function createPhone(api) {
  { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); }
  const wrap = document.getElementById('phone');
  wrap.className = 'iph-wrap';
  const KEY = 'naija-phone2';
  const S = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
  S.photos = S.photos || []; S.mine = S.mine || []; S.followers = S.followers ?? 37; S.wall = S.wall ?? 0; S.recents = S.recents || []; S.tx = S.tx || []; S.threads = S.threads || null; S.name = S.name || '';
  const save = () => { for (let i = 0; i < 4; i++) { try { localStorage.setItem(KEY, JSON.stringify(S)); return; } catch (e) { if (S.photos.length > 4) S.photos.splice(S.photos.length - 3, 3); else return; } } };
  const R = { open: false, app: null, view: null, feed: [], seeded: false, badge: { gist: 0, msg: 0 }, cam: false, selfie: false, call: null, gistTab: 'feed', phoneTab: 'contacts', dial: '' };

  // ---- the phone itself
  const dev = h('div', 'iph'), scr = h('div', 'iph-scr'); dev.append(scr); wrap.append(dev);
  // beside the phone: Close, Home (always back to the home screen) and Back (one step back inside an app)
  const side = h('div', 'iph-side'), sideBtn = (b, k, label) => { b.className = 'iph-sb ' + k; b.innerHTML = `<i>${SB_ICON[k]}</i><span>${label}</span>`; b.dataset.g = k; b.setAttribute('aria-label', label === 'Close' ? 'Put the phone away' : label); return b; };
  const xBtn = document.getElementById('phClose') || h('button'); xBtn.type = 'button'; sideBtn(xBtn, 'close', 'Close');
  const homeB = sideBtn(btn('', [], () => { api.click && api.click(); toHome(); }), 'home', 'Home');
  const backB = sideBtn(btn('', [], () => { api.click && api.click(); goBack(); }), 'back', 'Back');
  side.append(xBtn, homeB, backB); wrap.prepend(side);
  side.addEventListener('pointerdown', e => e.stopPropagation());
  // the phone button in the corner: drawn here, with the count of new messages and Gist on it
  const pBtn = document.getElementById('phoneBtn'), pbN = h('span', 'pb-n'); pbN.hidden = true; let pbLast = 0;
  if (pBtn) { pBtn.innerHTML = `<span class="pb-ic">${PB_SVG}</span>`; pBtn.append(pbN); pBtn.addEventListener('animationend', () => pBtn.classList.remove('bump')); }
  dev.addEventListener('pointerdown', e => e.stopPropagation());
  dev.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
  scr.addEventListener('click', e => { const li = e.target.closest && e.target.closest('.iph-li'); if (!li || li.tagName === 'BUTTON' || e.target.closest('button,input,textarea,a')) return; const B = li.querySelectorAll(':scope>button'); if (B.length !== 1 || B[0].classList.contains('off')) return;
    if (/₦|buy|hire|pay|sack|sell|change|resign|leave|drop/i.test(B[0].textContent + ' ' + (B[0].getAttribute('aria-label') || ''))) { B[0].classList.remove('nudge'); void B[0].offsetWidth; B[0].classList.add('nudge'); } else B[0].click(); });
  const wall = h('div', 'iph-wall'); scr.append(wall);
  const setWall = () => { const w = S.wall; wall.style.background = typeof w === 'number' ? (WALLS[w] || WALLS[0]).css : `url(${(S.photos.find(p => p.id === w) || {}).src || ''}) center/cover`; if (typeof w === 'number') wall.style.backgroundSize = 'cover'; };
  const st = h('div', 'iph-st'), timeEl = h('span'); timeEl.id = 'phTime';
  const sig = h('div', 'iph-sig'), bars = h('span', 'iph-bars'); for (const k of [1.1, 1.7, 2.3, 2.8]) { const i = h('i'); i.style.height = k + 'cqw'; bars.append(i); }
  const bat = h('span', 'iph-bat'), batI = h('i'); bat.append(batI); sig.append(h('span', null, 'MTN'), bars, h('span', null, '5G'), bat); st.append(timeEl, sig); scr.append(st);
  const isl = h('div', 'iph-isl'); scr.append(isl);
  const home = h('div', 'iph-home'); scr.append(home);
  const bar = h('div', 'iph-bar'), barHit = btn('iph-barhit', [], () => toHome(), 'Home'); scr.append(bar, barHit);

  // every app: its name and, in plain words, what it is for. They stand in groups on the home screen
  const go = k => () => openApp(k), A1 = {
    hustle: ['My Job', 'What to do now, and how to earn'], services: ['Services', 'Hire a cleaner, cook, nurse, mechanic. Or work and earn'], work: ['Deliveries', 'Carry packages across Lagos for quick cash'], farm: ['My Farm', 'Your crops, animals, store and today\'s prices'], mega: ['Big Business', 'Own a company worth billions. For people who have been the boss'], ranks: ['Work Ranks', 'The boss and staff of every workplace, and how to take the seat'], school: ['School', 'Apply to a school, get a certificate, earn more'], prin: ['Principal', 'Accept the students of both schools'], laptop: ['Laptop', 'Online street story. Risky money!'],
    wallet: ['Bank', 'Your balance, send money, loans'], rich: ['Rich List', 'How much you are worth, and who is richest'], cbn: ['CBN Job', 'The Central Bank: for bankers who reached the top'], teachjob: ['Teacher', 'Teach a class of 20 pupils, from Nursery to University'], nannyjob: ['School Nanny', 'Clean the classes and help the children'], bankjob: ['Bank Job', 'Become a banker: 20 banks, 15 posts, then the CBN'], civiljob: ['Civil Service', 'Work for the government: 5 places, 17 levels, your integrity'], hoteljob: ['Hotel Job', 'Start as a cleaner, climb to Hotel Manager'], bouncerjob: ['Security Job', 'Guard a night club, only at night'], hospitaljob: ['Hospital Job', 'Nurse, doctor, surgeon: climb to Head Doctor'],
    officejob: ['Office Job', 'Work with your school certificate: your own desk, 7 careers'], guardjob: ['Guard Job', 'Security officer: guard schools, the CBN gate, the airport'], footballjob: ['Football', 'Play for a team: matches, training, your shirt'],
    home: ['Furniture', 'Buy furniture and see what is in your store'], pets: ['Pets', 'Buy a pet for your house, its food and its clothes'], tokunbo: ['Used Goods', 'Tokunbo market: buy and sell second-hand furniture'], rent: ['Rent', 'Your room, your rent, and houses to let'], cars: ['My Cars', 'Find your car, or have a driver bring it'],
    maps: ['Map', 'Every place in Lagos, and the way to it', () => { api.openMap(); }], ride: ['Taxi', 'Naija Ride: book a car or okada'], weather: ['Weather', 'Rain or sun today'],
    love: ['Love', 'Find a date, your partner, your wedding'], photos: ['Photos', 'The pictures you snapped'], politics: ['Politics', 'Join a party, vote, run for office'],
    storejob: ['Store Job', 'Sell furniture: from cleaner to Store Manager'],
    sos: ['Police', 'Call 112 for help', () => { openApp('phone'); startCall(CONTACTS.find(c => c.police)); }], settings: ['Settings', 'Your name and wallpaper'],
    orders: ['Orders', 'Customers call you: sew, cook, paint, repair, snap'], daily: ['Daily Gift', 'A gift every day, and three small tasks'],
  }, GROUPS = [['Work and earn', ['hustle', 'civiljob', 'bankjob', 'hoteljob', 'storejob', 'hospitaljob', 'officejob', 'bouncerjob', 'footballjob', 'teachjob', 'guardjob', 'nannyjob', 'work', 'services', 'ranks', 'farm', 'school', 'mega', 'prin', 'laptop', 'cbn']], ['Every day', ['daily', 'orders']], ['Move around', ['maps', 'ride', 'weather']], ['House and cars', ['home', 'pets', 'tokunbo', 'rent', 'cars']], ['My money', ['wallet', 'rich']], ['Help', ['sos', 'settings']], ['People and fun', ['love', 'photos', 'politics']]];
  const HINT = { hustle: 'Press the green button. It shows you what to do and where to go.', work: 'Tap a job to take it. Then follow the green arrows on the road.', services: 'Tap a person to hire them, or tap Find work and earn.', farm: 'Your crops, animals and store. Prices change every day.', school: 'Pick a school, then a course. A certificate gives you more pay.', wallet: 'See your money, send it to a friend, or take a loan.', home: 'Buy furniture here, then place it when you are inside your house.', tokunbo: 'Used furniture from other people. Cheaper than new.', cars: 'Tap Find to see the way to your car, or Bring to have it driven to you.', ride: 'Choose where you are going. A driver comes and carries you there.', orders: 'Customers call you here. Take the order, do the work, get paid.', daily: 'Collect your gift every day. Do three small tasks for more.', gist: 'See what people post. Tap + to post your own photo.', love: 'Find a date, then call or visit them to grow the love.', pets: 'Buy a pet for your house. Feed it and bath it to keep it happy.', rent: 'Pay your rent here, or find a room to let.', ranks: 'Do your work every day to rise. The best worker becomes the boss.', mega: 'Big companies you can buy when you have been the boss.', politics: 'Join a party, vote, or run for office.', laptop: 'Risky money. Police can catch you.' };
  const appOf = k => [k, A1[k][0], A1[k][2] || go(k)], shown = k => k === 'prin' ? !!(api.prin && api.prin()) : k !== 'rent' || (api.rent && api.rent());
  const DOCK = [['phone', 'Phone', () => openApp('phone')], ['msg', 'Messages', () => openApp('msg')], ['gist', 'Gist', () => openApp('gist')], ['camera', 'Camera', () => openCamera()]];
  const badges = {};
  function appIcon([k, label, fn]) { const b = btn('iph-ic', [icon(k), h('span', null, label)], e => { const r = b.getBoundingClientRect(), s = scr.getBoundingClientRect(); R.origin = `${r.left - s.left + r.width / 2}px ${r.top - s.top + r.height / 3}px`; api.click && api.click(); fn(); }, label); b.dataset.g = k;
    if (k === 'gist' || k === 'msg' || k === 'daily' || k === 'prin') { const bd = h('div', 'iph-badge'); bd.hidden = true; b.append(bd); (badges[k] = badges[k] || []).push(bd); } return b; }
  let nowH, widT, widW, widC, widWi, widB, w2s = () => { };
  function buildHome() {
    home.textContent = '';
    const scr = h('div', 'iph-scroll'); scr.addEventListener('pointerdown', e => e.stopPropagation()); scr.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); scr.addEventListener('touchmove', e => e.stopPropagation(), { passive: true });
    const wid = h('div', 'iph-wid');
    const w1 = h('div', 'iph-w'); widT = h('div', 'ph-big'); widW = h('div', 'mid'); w1.append(h('small', null, 'Mushin, Lagos'), widT, widW);
    const w2 = btn('iph-w', [], () => openApp('wallet'), 'Wallet'); widC = h('div', 'mid'); widWi = h('small'); widC.style.fontSize = '6.4cqw'; widB = h('small', null, 'Wallet'); w2.append(widB, widC, widWi);
    w2s = () => { const b = BK.me && bankOf(BK.me.bank); w2.style.background = b ? `linear-gradient(135deg,${b.c}cc,${b.c2}cc)` : 'linear-gradient(135deg,rgba(15,155,88,.75),rgba(11,94,60,.75))'; }; w2s();
    wid.append(w1, w2); nowH = h('div'); scr.append(nowH, wid);
    const all = h('div', 'iph-groups'), help = btn('iph-ask', [h('b', null, '?'), h('span', null, 'What is each app for?')], () => openApp('allapps'), 'What is each app for?'); scr.append(help);
    for (const [t, L] of GROUPS) { const K = L.filter(shown), g = h('div', 'iph-grp' + (K.length < 3 ? ' half' : '')), grid = h('div', 'iph-grid'); if (!all.firstChild) g.dataset.g = 'apps'; K.forEach(k => grid.append(appIcon(appOf(k)))); g.append(h('div', 'iph-gt', t), grid); all.append(g); } scr.append(all);
    home.append(scr);
    const dock = h('div', 'iph-dock'); dock.dataset.g = 'dock'; DOCK.forEach(a => dock.append(appIcon(a))); home.append(dock);
    refreshHome(); setBadges();
  }
  // the green card: what to do now, and one big button that does it
  function nowCard(big) { const g = api.goal && api.goal(); if (!g) return null; const p = g.of ? Math.min(100, Math.round(g.n / g.of * 100)) : -1, c = btn('nw' + (big ? ' mj-go' : '') + (g.hot ? ' hot' : ''), [h('small', null, h('span', null, 'Do this now'), g.tag ? h('span', null, g.tag) : null), h('b', null, g.t.replace(/[{}[\]]/g, ''))], () => { api.click && api.click(); api.goalGo(); }, 'Do this now: ' + g.t);
    if (p >= 0) { const q = h('div', 'br'), i = h('i'); i.style.width = Math.max(2, p) + '%'; q.append(i); c.append(q); } if (g.btn) c.append(h('span', 'gb', g.btn === 'SHOW WAY' ? 'SHOW ME THE WAY' : g.btn)); c.dataset.k = [g.t, g.tag, p, g.btn].join('|'); return c; }
  function refreshHome() {
    if (nowH) { const c = nowCard(); if (!c) nowH.textContent = ''; else if (!nowH.firstChild || nowH.firstChild.dataset.k !== c.dataset.k) nowH.replaceChildren(c); }
    const t = api.clock(); timeEl.textContent = t; if (widT) { widT.textContent = t; widW.textContent = `${wxIcon()} ${api.weather()} · ${temp()}°`; widC.textContent = api.naira(api.cash()); widWi.textContent = BK.me ? '••' + BK.me.acct.slice(-4) + ' · Balance' : 'Balance'; widB.textContent = BK.me ? bankOf(BK.me.bank).name : 'Wallet'; w2s(); }
    const lvl = Math.max(.12, 1 - ((Date.now() / 60000) % 240) / 300); batI.style.width = Math.round(lvl * 100) + '%'; batI.style.background = lvl < .2 ? '#ff3b30' : '#fff';
  }
  const temp = () => { const hr = api.hour(), base = 27 + 5 * Math.cos((hr - 14) / 24 * 6.283); return Math.round(base - api.rain() * 4); };
  const wxIcon = () => { const w = (api.weather() || '').toLowerCase(), hr = api.hour(); return /storm|thunder/.test(w) ? '⛈️' : /rain/.test(w) ? '🌧️' : /cloud|haz|harmat/.test(w) ? '⛅' : (hr < 6.3 || hr > 18.7) ? '🌙' : '☀️'; };
  function setBadges() { for (const k in badges) for (const b of badges[k]) { const n = (R.badge[k] || 0) + (k === 'msg' ? R.dm || 0 : 0); b.hidden = !n; b.textContent = n > 9 ? '9+' : n; }
    const n = Object.values(R.badge).reduce((a, b) => a + b, R.dm || 0); pbN.hidden = !n; pbN.textContent = n > 99 ? '99+' : n;
    if (pBtn) { pBtn.setAttribute('aria-label', n ? `Your phone, ${n} new` : 'Your phone'); if (n > pbLast) { pBtn.classList.remove('bump'); void pBtn.offsetWidth; pBtn.classList.add('bump'); } } pbLast = n; }

  // ---- apps: one screen at a time, with a back button
  function frameApp(title, { light = false, back = null, right = null } = {}) {
    const same = R.view && R.view.dataset.app === R.app + ':' + title, sc0 = same && R.body ? R.body.scrollTop : 0; if (R.view) R.view.remove(); home.classList.add('away');
    const v = h('div', 'iph-app' + (light ? ' light' : '')); v.dataset.app = R.app + ':' + title; if (R.origin) v.style.transformOrigin = R.origin; if (same) v.style.animation = 'none';
    const nav = h('div', 'iph-nav'), t = h('h1', null, title);
    if (back) nav.append(btn('iph-back', [h('b', null, '‹'), back[0]], back[1]));
    else nav.append(t);
    if (back) { t.style.fontSize = '4.6cqw'; t.style.textAlign = 'center'; nav.append(t); }
    nav.append(right || h('span', 'iph-act'));
    const body = h('div', 'iph-body'); v.append(nav, body); scr.insertBefore(v, isl); if (R.app && R.app !== R.hintK) { R.hintK = R.app; R.hint = null; const t = HINT[R.app], n = (S.hint = S.hint || {})[R.app] || 0; if (t && n < 2) { S.hint[R.app] = n + 1; save(); R.hint = R.app; } } if (R.hint && R.hint === R.app && !back) { const q = btn('iph-tip', [h('i', null, 'i'), h('span', null, HINT[R.app]), h('u', null, '×')], () => { R.hint = null; S.hint[R.app] = 9; save(); q.remove(); }, 'Hide this'); body.append(q); }
    R.view = v; R.body = body; R.back = back ? back[1] : goHome; syncNav(); if (sc0) requestAnimationFrame(() => { body.scrollTop = sc0; }); return body;
  }
  function goHome() { R.app = null; R.hintK = null; R.back = null; if (R.view) { const v = R.view; v.style.transition = 'transform .22s, opacity .22s'; v.style.transform = 'scale(.4)'; v.style.opacity = '0'; setTimeout(() => v.remove(), 220); R.view = null; } home.classList.remove('away'); refreshHome(); setBadges(); syncNav(); }
  function toHome() { if (R.call) endCall(true); const b = scr.querySelector('.iph-hud'); if (b) b.remove(); goHome(); }
  function goBack() { if (R.call) { endCall(); return; } if (!R.app) return; (R.back || goHome)(); }
  function syncNav() { backB.disabled = !(R.app || R.call); }
  function phToast(t) { const o = scr.querySelector('.iph-hud'); if (o) o.remove(); const d = h('div', 'iph-hud', t); scr.append(d); setTimeout(() => d.remove(), 1900); }
  function openApp(k, arg) { if (api.indoors && api.indoors() && ['ride', 'work', 'hustle', 'farm', 'yahoo'].includes(k)) { phToast('Go outside first'); return; } R.app = k; ({ love: loveApp, hustle: hustleApp, ride: rideApp, work: workApp, farm: farmApp, home: homeApp, tokunbo: tokunboApp, rent: rentApp, gist: gistApp, msg: msgApp, phone: phoneApp, photos: photosApp, wallet: walletApp, weather: weatherApp, settings: settingsApp, cbn: cbnApp, bankjob: bankjobApp, civiljob: p => postApp('civiljob', 'Civil Service', p), hoteljob: p => postApp('hoteljob', 'Hotel Job', p), storejob: p => postApp('storejob', 'Store Job', p), bouncerjob: p => postApp('bouncerjob', 'Security Job', p), footballjob: p => postApp('footballjob', 'Football', p), nannyjob: p => postApp('nannyjob', 'School Nanny', p), teachjob: teachjobApp, guardjob: p => postApp('guardjob', 'Guard Job', p), hospitaljob: p => postApp('hospitaljob', 'Hospital Job', p), officejob: p => postApp('officejob', 'Office Job', p), laptop: laptopApp, politics: politicsApp, rich: richList, cars: carsApp, orders: ordersApp, daily: dailyApp, school: schoolApp, prin: prinApp, ranks: ranksApp, mega: megaApp, services: servicesApp, pets: petsApp, allapps: allApps })[k](arg); }

  // what each app is for: tap one to open it
  function allApps() { const b = frameApp('Your apps', { light: true });
    for (const [t, L] of GROUPS) { b.append(h('div', 'iph-h', t)); const G = h('div', 'iph-list'); for (const k of L.filter(shown)) { const ic = icon(k), tx = h('div', 'tx'); tx.append(h('b', null, A1[k][0]), h('small', null, A1[k][1])); const r = btn('iph-li sv-li', [ic, tx], appOf(k)[2], A1[k][0]); ic.style.cssText += ';width:11.5cqw;height:11.5cqw;flex:none'; G.append(r); } b.append(G); }
    b.append(h('div', 'iph-h', 'At the bottom')); const G = h('div', 'iph-list'); for (const [k, n, x] of [['phone', 'Phone', 'Call people and the police'], ['msg', 'Messages', 'Your texts and bank alerts'], ['gist', 'Gist', 'What people post, and house parties'], ['camera', 'Camera', 'Snap photos and selfies']]) { const ic = icon(k), tx = h('div', 'tx'); tx.append(h('b', null, n), h('small', null, x)); ic.style.cssText += ';width:11.5cqw;height:11.5cqw;flex:none'; G.append(btn('iph-li sv-li', [ic, tx], () => DOCK.find(d => d[0] === k)[2](), n)); } b.append(G); }
  // rows of a list: a round picture, two lines, a bar, a button
  function svRows(b, L, again) { const G = h('div', 'iph-list'); for (const r of L) { const row = h('div', 'iph-li sv-li'), av = h('div', 'sv-av' + (r.live ? ' live' : '')), tx = h('div', 'tx'); if (r.lg) row.classList.add('lg'); if (r.img) { const im = h('img'); im.alt = ''; im.src = r.img; av.append(im); } else av.textContent = r.e || ''; tx.append(h('b', null, r.name), r.sub ? h('small', null, r.sub) : null);
      if (r.bar != null) { const q = h('div', 'sv-bar'), f = h('i'); f.style.width = Math.max(3, r.bar) + '%'; f.style.background = r.bar > 70 ? '#22a55b' : r.bar > 35 ? '#e0a100' : '#d6402b'; q.append(f); tx.append(q); } row.append(av, tx);
      if (r.btn) row.append(btn('sv-btn' + (r.off ? ' off' : r.gray ? ' gray' : ''), [r.btn], () => { if (r.off) return; r.act(); setTimeout(again, 80); }, `${r.btn}: ${r.name}`)); G.append(row); } b.append(G); }
  // Customer Orders (the rows: src/craft.js)
  function ordersApp() { const d = api.orders(), b = frameApp('Orders', { light: true }), again = () => { if (R.open && R.app === 'orders') ordersApp(); }; R.view.querySelector('h1').style.color = '#a02c78';
    for (const s of [...d.top, ...d.secs]) { if (s.h) b.append(h('div', 'iph-h', s.h)); if (s.rows) svRows(b, s.rows, again); if (s.note) b.append(h('div', 'iph-note', s.note)); } }
  // Pets: buy a pet, food and shampoo, and see how they are (the rows: src/pets.js)
  function petsApp() { const d = api.pets(), b = frameApp('Pets', { light: true }), again = () => { if (R.open && R.app === 'pets') petsApp(); }; R.view.querySelector('h1').style.color = '#9a5a1e'; for (const s of d.secs) { if (s.h) b.append(h('div', 'iph-h', s.h)); if (s.rows) svRows(b, s.rows, again); if (s.note) b.append(h('div', 'iph-note', s.note)); } }
  // Daily Gift: seven boxes for the days in a row, then today's three tasks
  function dailyApp() { const d = api.daily(), b = frameApp('Daily Gift'), again = () => { if (R.open && R.app === 'daily') dailyApp(); }, sh = api.nairaShort || api.naira; R.view.querySelector('h1').style.color = '#ffd54a';
    if (!(api.online && api.online())) { b.append(h('div', 'iph-note', 'Sign in to collect a gift every day. It is free.'), btn('iph-btn', ['Sign in'], () => api.openSignIn())); return; } if (!d) { api.dailyAsk(); b.append(h('div', 'iph-note', 'Loading…')); return; }
    const c = h('div', 'wx-card'); c.style.background = 'linear-gradient(135deg,#7a4a06,#2a1604)'; c.append(h('small', null, 'Days in a row'), h('div', 'ph-big', `🔥 ${d.run}`)); const g = h('div', 'dy-g'); d.gifts.forEach((n, i) => { const got = i < d.i || (i === d.i && d.took), now = i === d.i && !d.took; g.append(h('div', 'dy-d' + (got ? ' got' : now ? ' now' : '') + (i === 6 ? ' king' : ''), h('small', null, 'Day ' + (i + 1)), h('i', null, got ? '✅' : i === 6 ? '👑' : '🎁'), h('b', null, sh(n)))); }); c.append(g); b.append(c);
    const q = btn('iph-btn' + (d.took || d.wait ? ' gray' : ''), [d.took ? 'Collected. Come back tomorrow!' : d.wait ? `Opens after ${d.wait} minute${d.wait > 1 ? 's' : ''} of play` : `Collect ${api.naira(d.gifts[d.i])}`], () => { if (!d.took && !d.wait) api.dailyGet('gift'); }); b.append(q, h('div', 'iph-note', 'Miss one day and it starts again from day 1.'));
    const left = Math.max(0, d.end - Date.now()), H = Math.floor(left / 36e5), Mi = Math.floor(left % 36e5 / 6e4); b.append(h('div', 'iph-h', `Today's tasks · new ones in ${H}h ${Mi}m`));
    svRows(b, d.tasks.map(t => ({ e: t.got ? '✅' : t.e, name: t.t, sub: t.got ? 'Done and paid' : `${t.m ? sh(t.h) : t.h} of ${t.m ? sh(t.n) : t.n} · ${api.naira(d.task)}`, bar: Math.round(t.h / t.n * 100), btn: !t.got && t.h >= t.n ? 'Collect' : null, act: () => api.dailyGet('task', t.k) })), again);
    const all = d.tasks.every(t => t.got); svRows(b, [{ e: '🏆', name: 'Finish all three', sub: d.all ? 'Bonus paid. See you tomorrow!' : `Bonus ${api.naira(d.bonus)}`, btn: all && !d.all ? 'Collect' : null, act: () => api.dailyGet('all') }], again); }
  // Services: hire somebody, or find work (the game makes the rows: src/services.js)
  function servicesApp(arg) { if (arg && arg.work) { R.svT = 'work'; R.svForm = Date.now(); arg = undefined; } if (arg === undefined && !R.svIn) { R.svIn = 1; api.servicesOpen(); setTimeout(() => { R.svIn = 0; }, 4000); } R.svT = R.svT || 'hire'; const d = api.services(R.svT, R.svK), b = frameApp('Services', { light: true }); R.view.querySelector('h1').style.color = '#0f8f86';
    const again = () => { if (R.open && R.app === 'services') servicesApp(0); }, seg = h('div', 'iph-seg'); for (const [k, n] of [['hire', 'Hire somebody'], ['work', 'Find work']]) seg.append(btn(R.svT === k ? 'on' : '', [n], () => { R.svT = k; again(); })); b.append(seg);
    const rows = L => svRows(b, L, again);
    for (const s of d.top) { b.append(h('div', 'iph-h', s.h)); rows(s.rows); }
    if (d.kinds) { const c = h('div', 'sv-chips'); c.addEventListener('scroll', () => { R.svX = c.scrollLeft; }); for (const [k, e, n] of d.kinds) c.append(btn(k === d.kind ? 'on' : '', [`${e} ${n}`], () => { R.svK = k; again(); })); b.append(c); c.scrollLeft = R.svX || 0; }
    for (const s of d.secs) { if (s.h) b.append(h('div', 'iph-h', s.h)); if (s.rows) rows(s.rows);
      if (s.form) { const f = s.form, G = h('div', 'iph-list sv-form'); if (f.me) { const c = h('div', 'sv-me'), t = h('div'); if (f.me.img) { const i = h('img'); i.alt = ''; i.src = f.me.img; c.append(i); } t.append(h('b', null, f.me.n), h('span', null, f.me.k), h('strong', null, f.me.p), h('small', null, f.on ? 'People see you like this now' : 'People will see you like this')); c.append(t); G.append(c); } if (!f.on) { const c = h('div', 'sv-chips'); c.style.margin = '0 -3.4cqw 3cqw'; for (const [k, e, n] of f.kinds) { const q = btn(k === f.k ? 'on' : '', [`${e} ${n}`], () => { f.pick(k); again(); }); q.style.background = k === f.k ? '' : '#eceef1'; c.append(q); }
          const P = [100000, 200000, 500000, 1e6, 2e6, 5e6, 1e7, 2e7, 5e7], i = Math.max(0, P.findIndex(v => v >= f.p)), pr = h('div', 'sv-pr'); pr.append(btn('', ['−'], () => { f.price(P[Math.max(0, i - 1)]); again(); }, 'Lower price'), h('b', null, api.naira(P[i])), btn('', ['+'], () => { f.price(P[Math.min(P.length - 1, i + 1)]); again(); }, 'Higher price')); G.append(c, pr); }
        const g = btn('iph-btn', [f.on ? 'Take me off the list' : 'I am available'], () => { f.go(); setTimeout(again, 80); }); g.style.background = f.on ? '#b3261e' : '#0f8f86'; g.style.width = '100%'; G.append(g); b.append(G); }
      if (s.note) b.append(h('div', 'iph-note', s.note)); } if (Date.now() - (R.svForm || 0) < 2500) { const f = b.querySelector('.sv-form'); if (f) f.scrollIntoView({ block: 'center' }); } }

  // my cars: where each one stands, the way to it, send it home, or have a driver bring it
  function carsApp() {
    const d = api.cars(), b = frameApp('My Cars'), N = api.naira, act = (k, i) => () => { const r = api.carDo(k, i); phToast(r.msg); if (r.ok) setTimeout(() => { if (R.app === 'cars') carsApp(); }, 60); };
    b.append(h('div', 'iph-note', 'Your cars go home by themselves every time you open the game.'));
    for (const c of d.rows) { const L = h('div', 'iph-list'), r = h('div', 'iph-li'), av = h('div', 'iph-av', c.i < 0 ? '🏍️' : '🚗'), tx = h('div', 'tx'); av.style.background = c.col; av.style.border = '2px solid rgba(255,255,255,.35)';
      const w = h('small', null, c.wreck ? '🔥 Damaged · ' + c.where : c.where); if (c.wreck) w.style.color = '#ff8a5c'; tx.append(h('b', null, c.name), w); r.append(av, tx); if (c.used) r.append(h('span', 'rt', 'tokunbo')); L.append(r); b.append(L); L.style.marginBottom = '1.5cqw';
      if (c.driving) { b.append(h('div', 'iph-note', '')); continue; }
      const row = h('div', 'bk-row'); if (!c.garage) row.append(btn('iph-btn', ['Find'], act('find', c.i))); row.append(btn('iph-btn gray', [c.wreck ? `Tow home ${N(d.tow)}` : 'Send home'], act('home', c.i)), btn('iph-btn gray', [`Bring · ${N(d.valet + (c.wreck ? d.tow : 0))}`], act('bring', c.i))); b.append(row); }
    if (d.rows.length < 2) b.append(h('div', 'iph-note', 'No car yet. Buy one at Oluwaseun Motors (tokunbo and new) or NAIJA MOTORS in Ikeja GRA.'));
  }
  // the rich list: how much you are worth, your money title and the next one, and the richest people in Lagos
  function richList(ask) {
    const d = api.rich(ask), b = frameApp('Rich List'), sh = api.nairaShort; R.view.querySelector('h1').style.color = '#ffd54a';
    const card = h('div', 'wx-card'); card.style.background = 'linear-gradient(135deg,#4a3508,#17110a)';
    const tt = h('div', 'mid', d.title.toUpperCase()); tt.style.color = d.col; tt.style.fontWeight = 800; card.append(h('small', null, 'You are worth'), h('div', 'ph-big', sh(d.w)), tt);
    if (d.next) { const bar = h('div'), f = h('i'); bar.style.cssText = 'height:2.2cqw;border-radius:2cqw;background:rgba(255,255,255,.16);overflow:hidden;margin:2.4cqw 0 1.4cqw'; f.style.cssText = `display:block;height:100%;border-radius:2cqw;background:${d.col};width:${Math.max(2, Math.round(d.next.p * 100))}%`; bar.append(f); card.append(bar, h('small', null, `${sh(d.next.n - d.w)} more and you be ${d.next.t}`)); }
    else card.append(h('small', null, 'Nobody pass you. You don reach the top!'));
    b.append(card, h('div', 'iph-note', `Money ${sh(d.cash)} · Houses and cars ${sh(d.prop)}${d.on ? ' · plus your businesses, minus any bank loan' : ''}`));
    b.append(h('div', 'iph-h', 'Richest in Lagos'));
    if (!d.on) { b.append(h('div', 'iph-note', 'Sign in to enter the rich list and see who is on top.'), btn('iph-btn', ['Sign in'], () => api.openSignIn())); return; }
    if (!d.list) { b.append(h('div', 'iph-note', 'Loading…')); return; }
    if (!d.list.length) { b.append(h('div', 'iph-note', 'No millionaire yet. Be the first!')); return; }
    const L = h('div', 'iph-list'), bg = ['#c9971c', '#8d97a3', '#a5642f'];
    d.list.forEach((r, i) => { const row = h('div', 'iph-li'), av = h('div', 'iph-av', String(i + 1)), tx = h('div', 'tx'), t = h('small', null, r.t + (r.on ? ' · online now' : '')); av.style.background = bg[i] || '#33363d'; t.style.color = r.c; t.style.opacity = 1;
      tx.append(h('b', null, r.n + (r.me ? ' (you)' : '')), t); const w = h('span', 'rt', sh(r.w)); w.style.opacity = 1; w.style.fontWeight = 700; if (r.me) row.style.background = 'rgba(255,213,74,.16)'; row.append(av, tx, w); L.append(row); });
    b.append(L); if (d.place && !d.list.some(r => r.me)) b.append(h('div', 'iph-note', `You are number ${d.place} in Lagos.`));
  }
  function rideApp() { const b = frameApp('Taxi'); b.id = 'phBody'; b.style.paddingTop = '0'; R.view.querySelector('h1').style.color = '#f2b705'; api.rideUI(); }
  function farmApp() {   // Oya Farm: your beds, animals, store, the pickup, today's prices (the farm itself is in src/farm.js)
    const d = api.farm && api.farm(); const b = frameApp('My Farm', { light: true }); R.view.querySelector('h1').style.color = '#2e7d1f';
    if (!d) { b.append(h('div', 'iph-note', 'The farm is still loading. Try again small time.')); return; }
    for (const sec of d.sections) { if (sec.h) b.append(h('div', 'iph-h', sec.h)); const L = h('div', 'iph-list');
      for (const r of sec.rows) { const row = h('div', 'iph-li' + (r.img ? ' sv-li lg' : '')), tx = h('div', 'tx'); if (r.img) { const v = h('div', 'sv-av'), i = h('img'); i.alt = ''; i.src = r.img; v.append(i); row.append(v); } tx.append(h('b', null, r.name), r.sub ? h('small', null, r.sub) : ''); if (r.warn) tx.firstChild.style.color = '#d0451b'; row.append(tx);
        if (r.btn) { const bb = btn('fm-btn' + (r.off ? ' off' : ''), [r.btn], () => { if (r.off || !r.act) return; r.act(); setTimeout(() => { if (R.app === 'farm') openApp('farm'); }, 60); }); row.append(bb); }
        L.append(row); }
      b.append(L); } }
  // ---------------------------------------------------------------- Naija Home: buy furniture for your house (src/home.js has the store, the boxes and the arranging)
  function homeApp(arg) {
    clearTimeout(R.homeT); const d = api.home && api.home();
    if (arg && arg.item && d) return homeItem(d, arg.item);
    if (arg && arg.tab) R.homeTab = arg.tab; const mineTab = R.homeTab === 'mine';
    const b = frameApp('Furniture', { light: true }); R.view.querySelector('h1').style.color = '#9a4322';
    const tb = h('div', 'hm-hs'); tb.append(btn(mineTab ? '' : 'on', ['Shop'], () => openApp('home', { tab: 'shop' })), btn(mineTab ? 'on' : '', ['My store'], () => openApp('home', { tab: 'mine' }))); b.append(tb);
    if (mineTab) return myStore(b);
    if (!d) { b.append(h('div', 'iph-note', 'The store is opening… one moment.')); R.homeT = setTimeout(() => { if (R.open && R.app === 'home') openApp('home'); }, 900); return; }
    const N = api.naira, px = Math.round(scr.clientWidth * .3);
    b.append(h('div', 'hm-ban', h('b', null, 'Furnish your house your way'), 'Order here and we deliver the box to your door in about 3 minutes (delivery fee applies). Buy at the NAIJA HOME showroom in Ikeja GRA to pay less, no delivery fee.'));
    if (d.boxes.length) {
      b.append(h('div', 'iph-h', 'Your boxes')); const L = h('div', 'iph-list');
      for (const x of d.boxes) { const row = h('div', 'iph-li'), tx = h('div', 'tx'); const st = !x.ready ? `On the way · ${x.mins} min` : x.where === 'door' ? 'At your door · carry it inside' : 'Inside, ready to open';
        const sm = h('small', x.ready ? 'hm-ok' : 'hm-way', st); tx.append(h('b', null, x.name), h('small', null, x.house), sm); row.append(tx); L.append(row); }
      b.append(L); R.homeT = setTimeout(() => { if (R.open && R.app === 'home' && R.view && R.view.dataset.app === 'home:Naija Home') openApp('home'); }, 15000);
    }
    if (!d.houses.length) b.append(h('div', 'iph-note', 'You need your own house first: rent the flat in Mushin, or buy a house in one of the estates. Then come back to furnish it.'));
    const cat = R.homeCat || 'all', cats = h('div', 'hm-cats');
    for (const c of [{ k: 'all', name: 'All' }, ...d.cats]) cats.append(btn(c.k === cat ? 'on' : '', [c.name], () => { R.homeCat = c.k; openApp('home'); }));
    b.append(cats);
    const g = h('div', 'hm-grid');
    for (const it of d.items) { if (cat !== 'all' && it.cat !== cat) continue;
      const th = h('div', 'hm-th'), im = h('i'); im.style.cssText = it.css(px) + `;width:${px}px;height:${px}px`; th.append(im);
      g.append(btn('hm-card', [th, h('b', null, it.name), h('span', 'pr', N(it.app)), h('small', null, `+ ${N(it.fee)} delivery`)], () => openApp('home', { item: it.id }), it.name)); }
    b.append(g);
  }
  const tokRow = (x, sub, ...bs) => { const row = h('div', 'iph-li'), im = h('i'), tx = h('div', 'tx'), px = Math.round(scr.clientWidth * .14); im.style.cssText = x.css(px) + `;width:${px}px;height:${px}px;flex:none;border-radius:8px`; tx.append(h('b', null, x.name)); if (sub) tx.append(h('small', null, sub)); row.append(im, tx, ...bs); return row; };
  const homeDo = (k, arg, f, ...a) => { const r = api.homeDo(f, ...a); if (r && r.msg) phToast(r.msg); setTimeout(() => { if (R.open && R.app === k) openApp(k, arg); }, 60); return r; };
  // My store: everything you packed away (it needs no building: it lives on the phone), and what stands in your houses
  function myStore(b) {
    const m = api.market && api.market(); if (!m) { b.append(h('div', 'iph-note', 'One moment…')); R.homeT = setTimeout(() => { if (R.open && R.app === 'home') openApp('home'); }, 900); return; }
    b.append(h('div', 'hm-ban', h('b', null, 'Your store'), 'What you pack away waits here, free. Bring it out in any of your houses, or sell it on Tokunbo Market.'));
    if (!m.store.length) b.append(h('div', 'iph-note', 'Your store is empty.'));
    else { const L = h('div', 'iph-list'); for (const x of m.store) L.append(tokRow(x, x.n > 1 ? `${x.n} pieces` : '', btn('fm-btn' + (m.here ? '' : ' off'), ['Place'], () => { const r = api.homeDo('place', x.id); if (r && r.ok) api.close ? api.close() : close(); else phToast((r && r.msg) || 'Try again'); }), btn('fm-btn', ['Sell'], () => openApp('tokunbo', { sell: x.id })))); b.append(L); if (!m.here) b.append(h('div', 'iph-note', 'Enter one of your houses to place a piece.')); }
    for (const s of m.inHouse) { if (!s.items.length) continue; b.append(h('div', 'iph-h', `In ${s.short}`)); const L = h('div', 'iph-list'); for (const x of s.items) L.append(tokRow(x, '', btn('fm-btn', ['Take out'], () => homeDo('home', null, 'packFrom', s.id, x.i, x.id)))); b.append(L); }
  }
  // Tokunbo Market: second-hand furniture, much cheaper than the shop; and sell what you no longer need
  function tokunboApp(arg) {
    const m = api.market && api.market(), N = api.naira, again = a => openApp('tokunbo', a);
    if (arg && arg.tab) R.tokTab = arg.tab;
    if (m && arg && arg.sell) { const x = m.store.find(q => q.id === arg.sell); if (x) { const b = frameApp('Sell', { light: true, back: ['Market', () => again({ tab: 'sell' })] }), px = Math.round(scr.clientWidth * .5), big = h('div', 'hm-big'), im = h('i'); im.style.cssText = x.css(px) + `;width:${px}px;height:${px}px`; big.append(im);
        b.append(big, h('div', 'hm-name', x.name), h('div', 'hm-sz', 'Pick your price. A lower price sells faster.')); const L = h('div', 'iph-list'); x.tiers.forEach((t, i) => { const row = h('div', 'iph-li'), tx = h('div', 'tx'); tx.append(h('b', null, t.name), h('small', null, `Sells in about ${Math.ceil(t.mins)} min`)); row.append(tx, btn('fm-btn', [N(t.price)], () => homeDo('tokunbo', { tab: 'sell' }, 'tokSell', x.id, i))); L.append(row); }); b.append(L); return; } }
    if (m && arg && arg.buy) { const o = m.offers.find(q => q.k === arg.buy); if (o) { const b = frameApp('Item', { light: true, back: ['Market', () => again({ tab: 'buy' })] }), px = Math.round(scr.clientWidth * .5), big = h('div', 'hm-big'), im = h('i'), tot = o.price + o.fee; im.style.cssText = o.css(px) + `;width:${px}px;height:${px}px`; big.append(im);
        b.append(big, h('div', 'hm-name', o.name), h('div', 'hm-sz', `${o.cond} · ${o.who}`)); const rc = h('div', 'hm-rc'), row = (k, v, c) => { const r = h('div', c); r.append(h('span', null, k), h('b', null, v)); rc.append(r); }; row('New in the shop', N(o.shop)); row('Second-hand price', N(o.price)); row('Delivery', N(o.fee)); row('You pay', N(tot), 'tot'); b.append(rc);
        if (!m.houses.length) { b.append(h('div', 'iph-note', 'You need your own house first.')); return; } if (!m.houses.some(x => x.id === R.homeHouse)) R.homeHouse = m.houses[0].id;
        b.append(h('div', 'iph-h', 'Deliver to')); const hs = h('div', 'hm-hs'); for (const x of m.houses) hs.append(btn(x.id === R.homeHouse ? 'on' : '', [x.short], () => { R.homeHouse = x.id; again({ buy: o.k }); })); b.append(hs);
        const poor = api.cash() < tot; b.append(btn('hm-go' + (poor ? ' off' : ''), [poor ? `You need ${N(tot)}` : `Buy · ${N(tot)}`], () => { if (poor) { phToast('Not enough money'); return; } homeDo('tokunbo', { tab: 'buy' }, 'tokBuy', o.k, R.homeHouse); })); return; } }
    const b = frameApp('Used Goods', { light: true }); R.view.querySelector('h1').style.color = '#14663a';
    if (!m) { b.append(h('div', 'iph-note', 'The market is opening… one moment.')); clearTimeout(R.homeT); R.homeT = setTimeout(() => { if (R.open && R.app === 'tokunbo') again(); }, 900); return; }
    const sell = R.tokTab === 'sell', tb = h('div', 'hm-hs'); tb.append(btn(sell ? '' : 'on', ['Buy'], () => again({ tab: 'buy' })), btn(sell ? 'on' : '', ['Sell'], () => again({ tab: 'sell' }))); b.append(tb);
    if (!sell) { const ban = h('div', 'hm-ban', h('b', null, 'Second-hand, still correct'), `Used furniture for about half the shop price. New things come in ${m.next >= 60 ? Math.round(m.next / 60) + ' h' : m.next + ' min'}.`); ban.style.cssText = 'background:linear-gradient(135deg,#dff3e6,#b4e0c4);color:#123d25'; ban.firstChild.style.color = '#14663a'; b.append(ban);
      const g = h('div', 'hm-grid'), px = Math.round(scr.clientWidth * .3); for (const o of m.offers) { const th = h('div', 'hm-th'), im = h('i'); im.style.cssText = o.css(px) + `;width:${px}px;height:${px}px`; th.append(im); g.append(btn('hm-card', [th, h('b', null, o.name), h('span', 'pr', N(o.price)), h('small', null, `${o.cond} · new ${N(o.shop)}`)], () => again({ buy: o.k }), o.name)); } b.append(g); if (!m.offers.length) b.append(h('div', 'iph-note', 'You don buy everything! Check back later.')); return; }
    if (m.mine.length) { b.append(h('div', 'iph-h', 'For sale now')); const L = h('div', 'iph-list'); for (const x of m.mine) L.append(tokRow(x, `${N(x.price)} · waiting for a buyer`, btn('fm-btn off', ['Take back'], () => homeDo('tokunbo', { tab: 'sell' }, 'tokBack', x.i, x.id)))); b.append(L); }
    b.append(h('div', 'iph-h', 'In your store')); if (!m.store.length) b.append(h('div', 'iph-note', 'Nothing to sell. Pack a piece away in your house first, or take one out in Naija Home → My store.'));
    else { const L = h('div', 'iph-list'); for (const x of m.store) L.append(tokRow(x, `${x.n > 1 ? x.n + ' pieces · ' : ''}up to ${N(x.tiers[2].price)}`, btn('fm-btn', ['Sell'], () => again({ sell: x.id })))); b.append(L); }
  }
  function homeItem(d, id) {
    const it = d.items.find(x => x.id === id); if (!it) return openApp('home'); const N = api.naira;
    const b = frameApp('Item', { light: true, back: ['Store', () => openApp('home')] }); const px = Math.round(scr.clientWidth * .62);
    const big = h('div', 'hm-big'), im = h('i'); im.style.cssText = it.css(px) + `;width:${px}px;height:${px}px`; big.append(im); b.append(big);
    b.append(h('div', 'hm-name', it.name), h('div', 'hm-sz', `${it.w.toFixed(1)} m × ${it.d.toFixed(1)} m · comes in a big box`));
    const rc = h('div', 'hm-rc'), row = (k, v, c) => { const r = h('div', c); r.append(h('span', null, k), h('b', null, v)); rc.append(r); };
    row('Price in the app', N(it.app)); row('Delivery to your door', N(it.fee)); row('You pay', N(it.total), 'tot'); b.append(rc);
    b.append(h('div', 'iph-note', `At the showroom in Ikeja GRA: ${N(it.shop)}, and it waits inside your house for you.`));
    if (!d.houses.length) { b.append(h('div', 'iph-note', 'You need your own house first (the flat in Mushin, or an estate house).')); return; }
    if (!d.houses.some(x => x.id === R.homeHouse)) R.homeHouse = d.houses[0].id;
    b.append(h('div', 'iph-h', 'Deliver to'));
    const hs = h('div', 'hm-hs'); for (const x of d.houses) hs.append(btn(x.id === R.homeHouse ? 'on' : '', [x.short], () => { R.homeHouse = x.id; openApp('home', { item: id }); })); b.append(hs);
    const poor = api.cash() < it.total;
    b.append(btn('hm-go' + (poor ? ' off' : ''), [poor ? `You need ${N(it.total)}` : `Order · ${N(it.total)}`], () => {
      if (poor) { phToast('Not enough money'); return; } const r = api.homeOrder(id, R.homeHouse); phToast(r && r.ok ? 'Order placed! 📦' : (r && r.msg) || 'Order failed'); if (r && r.ok) setTimeout(() => { if (R.open && R.app === 'home') openApp('home'); }, 700); }));
  }
  // My family: the friends who live in your house with you (or the family you live with)
  function famUI(b) {
    const F = api.family, s = F && F.st(); if (!s || !s.on) return; const again = () => setTimeout(() => { if (R.open && R.app === 'rent') openApp('rent'); }, 500);
    const L = h('div', 'iph-list'), row = (t, sub, acts) => { const r = h('div', 'iph-li'), tx = h('div', 'tx'); tx.append(h('b', null, t), h('small', null, sub)); r.append(tx); for (const [l, f, off] of acts) { const q = btn('fm-btn' + (off ? ' off' : ''), [l], () => { f(); again(); }); r.append(q); } L.append(r); };
    b.append(h('div', 'iph-h', 'My family'), L);
    for (const n of s.ask) row(n, 'wants you to live in their house', [['Yes', () => F.yes(n)], ['No', () => F.no(n), 1]]);
    if (s.at) { row(`You live with ${s.at.n}`, `${s.at.l}${s.at.e ? ' · ' + s.at.e : ''} · no rent for you`, [['Show me', () => { F.way(); phToast('Your map don show the way ✅'); }], ['Move out', () => { if (confirm(`Move out of ${s.at.n}'s house?`)) F.leave(); }, 1]]); return; }
    for (const q of s.own) row(q.n, q.st ? `${q.on ? 'online' : 'offline'} · lives with you` : 'you asked them, no answer yet', [[q.st ? 'Remove' : 'Cancel', () => { if (!q.st || confirm(`Remove ${q.n} from your family? They can no longer enter your house.`)) F.rm(q.n); }, 1]]);
    if (s.can && s.own.length < s.max) for (const f of s.friends) row(f.n, f.on ? 'your friend · online' : 'your friend · offline', [['Add', () => { F.add(f.n); phToast('Invitation sent ✅'); }]]);
    if (!L.children.length) L.remove();
    b.append(h('div', 'iph-note', !s.can ? 'Rent or buy a house first. Then you can add friends as family, and they live there with you.' : s.own.length || s.friends.length ? `Family enter your house any time, sleep, cook and bath there, and pay no rent. You are the landlord: you can remove them. Up to ${s.max} people.` : 'Add friends first (the friends button on the screen). Then you can make them family, and they live in your house with you.'));
  }
  function rentApp() {   // Rent: your room's days left, the landlord's notice, pay from anywhere
    const d = api.rent && api.rent(); const b = frameApp('Rent', { light: true }); R.view.querySelector('h1').style.color = '#9a6a08';
    if (!d) { b.append(h('div', 'iph-note', 'You no dey rent now. When you rent a room, your rent go show here.')); famUI(b); return; }
    const card = h('div', 'hm-ban'); card.style.background = d.ntc ? 'linear-gradient(135deg,#ffd9d2,#f5a89a)' : 'linear-gradient(135deg,#fff1c7,#f5d27a)'; card.style.color = '#3b2a05';
    const letsUI = () => { famUI(b); if (!d.lets || !d.lets.length) return; const L2 = h('div', 'iph-list'); b.append(h('div', 'iph-h', 'Houses to let near you'), L2);
      for (const r of d.lets) { const row = h('div', 'iph-li'), tx = h('div', 'tx'); tx.append(h('b', null, `${r.name} · ${api.naira(r.p)} a day`), h('small', null, r.sub)); row.append(tx, btn('fm-btn', [r.mine ? 'Yours' : 'Show me'], () => { r.go(); phToast('Your map don show the way ✅'); })); L2.append(row); }
      b.append(h('div', 'iph-note', 'Go there and talk to the agent by the TO LET board. You fit look inside free before you pay.')); };
    if (d.none) { b.append(h('div', 'iph-note', 'You no dey rent now. Pick a house below, or buy one for good if your money strong.')); letsUI(); return; }
    if (d.own) { card.append(h('b', null, d.free ? 'Your first home' : 'Your own house'), d.free ? `${d.place}. Free until you rent or buy a better place.` : `${d.place}. You bought it: no rent for life.`); b.append(card); letsUI(); return; }
    card.append(h('b', null, d.ntc ? 'RENT DUE' : d.on ? 'Rent paid' : 'Rent finished'), d.ntc ? `Landlord's notice: ${d.left} left before he throws your load out. Pay now.` : d.on ? `${d.place}: paid for ${d.left} more. Pay more days any time.` : 'Pay to get your room back.');
    b.append(card, h('div', 'iph-h', 'Pay the landlord'));
    const L = h('div', 'iph-list');
    for (const r of d.rows) { const row = h('div', 'iph-li'), tx = h('div', 'tx'); tx.append(h('b', null, r.name), h('small', null, r.sub)); row.append(tx);
      row.append(btn('fm-btn' + (r.off ? ' off' : ''), [api.naira(r.price)], () => { if (r.off) { phToast('Not enough money'); return; } r.act(); phToast('Rent paid ✅'); setTimeout(() => { if (R.open && R.app === 'rent') openApp('rent'); }, 400); })); L.append(row); }
    b.append(L, h('div', 'iph-note', `You have ${api.naira(d.cash)}. ${d.who} · ${d.place}. Paying here is the same as paying at the gate.`)); letsUI();
  }
  function loveApp() {   // Love: your babe (or guy), the love meter, money, gifts and dates (the game makes the rows)
    const d = api.love && api.love(); const b = frameApp('Love', { light: true }); R.view.querySelector('h1').style.color = '#d6336c';
    if (!d) { b.append(h('div', 'iph-note', 'Loading…')); return; }
    for (const sec of d.sections) { if (sec.h) b.append(h('div', 'iph-h', sec.h)); const L = h('div', 'iph-list');
      for (const r of sec.rows) { const row = h('div', 'iph-li'), tx = h('div', 'tx'); tx.append(h('b', null, r.name), r.sub ? h('small', null, r.sub) : ''); if (r.warn) tx.firstChild.style.color = '#d6336c'; row.append(tx);
        if (r.btn) { const bb = btn('fm-btn' + (r.off ? ' off' : ''), [r.btn], () => { if (r.off || !r.act) return; r.act(); setTimeout(() => { if (R.open && R.app === 'love') openApp('love'); }, 60); }); row.append(bb); }
        L.append(row); }
      b.append(L); } }
  function politicsApp() {   // Politics: the seats, the week, your votes (the game makes the rows)
    const d = api.politics && api.politics(); const b = frameApp('Politics', { light: true }); R.view.querySelector('h1').style.color = '#1f7a3f';
    if (!d) { b.append(h('div', 'iph-note', 'Loading…')); return; }
    for (const sec of d.sections) { if (sec.h) b.append(h('div', 'iph-h', sec.h)); const L = h('div', 'iph-list');
      for (const r of sec.rows) { const row = h('div', 'iph-li'), tx = h('div', 'tx'); tx.append(h('b', null, r.name), r.sub ? h('small', null, r.sub) : ''); if (r.warn) tx.firstChild.style.color = '#d6336c'; row.append(tx);
        if (r.btn) { const bb = btn('fm-btn' + (r.off ? ' off' : ''), [r.btn], () => { if (r.off || !r.act) return; r.act(); setTimeout(() => { if (R.open && R.app === 'politics') openApp('politics'); }, 60); }); row.append(bb); }
        L.append(row); }
      b.append(L); } }
  function schoolApp(k) {   // School: your course, the two schools, applying (the game makes the rows)
    R.scK = k || ''; const d = api.school(R.scK), b = k ? frameApp(d.title, { light: true, back: ['School', () => openApp('school')] }) : frameApp('School', { light: true }); R.view.querySelector('h1').style.color = k === 'vip' ? '#16284f' : '#d9680f'; rowsOf(d, b); }
  function prinApp() {   // Principal: only on the phone of the player who has the seat
    const d = api.prin(), b = frameApp('Principal', { light: true }); R.view.querySelector('h1').style.color = '#16284f'; if (!d || d.wait) { b.append(h('div', 'iph-note', d ? 'Loading…' : 'You are not the Principal now.')); return; }
    const H = h('div', 'cb-hero wk'); H.style.background = 'linear-gradient(140deg,#16284f,#0b1530)'; H.append(h('small', null, 'Applications waiting'), h('b', null, String(d.list.length)), h('small', null, `Today: ${d.day.done} answered · ${d.day.no} of ${d.day.max} refusals · ${d.day.paid ? d.pay + ' paid' : 'answer one to earn ' + d.pay}`)); b.append(H);
    { const L = h('div', 'iph-list'), row = h('div', 'iph-li'), tx = h('div', 'tx'), done = d.insp >= d.of; tx.append(h('b', null, 'Visit classes'), h('small', 'wrap', done ? 'Your two visits are done today. Come back tomorrow.' : `Look at the board, a book and the floor. Up to ${d.ipay} for every visit · ${d.insp} of ${d.of} today`)); row.append(tx, btn('fm-btn' + (done ? ' off' : ''), [done ? 'DONE' : 'GO'], () => { if (!done) d.go(); })); L.append(row); b.append(L, h('div', 'iph-h', 'Applications')); }
    if (!d.list.length) b.append(h('div', 'iph-note', 'Nobody is waiting. New applications come here at once.'));
    for (const a of d.list) { const L = h('div', 'iph-list'), row = h('div', 'iph-li'), tx = h('div', 'tx'); tx.append(h('b', null, a.n.replace(/_/g, ' ')), h('small', 'wrap', `${a.what} · ${a.where}`), h('small', null, a.more)); row.append(tx); L.append(row);
      const g = h('div', 'sk-row'); if (R.prNo === a.u) { for (const [k, t] of Object.entries(d.why)) g.append(btn('fm-btn no', [t], () => { R.prNo = 0; d.say(a.u, false, k); })); g.append(btn('fm-btn', ['BACK'], () => { R.prNo = 0; openApp('prin'); })); }
      else { g.append(btn('fm-btn', ['ACCEPT'], () => d.say(a.u, true))); if (!a.last) g.append(btn('fm-btn no', ['REFUSE'], () => { R.prNo = a.u; openApp('prin'); })); } L.append(g); b.append(L); } }
  // sacking: SACK opens the reasons under the name; a reason sends it
  function sackBtn(L, row, key, why, send) {
    const b = btn('fm-btn no', [R.sack === key ? 'CANCEL' : 'SACK'], () => { R.sack = R.sack === key ? null : key; openApp(R.app, R.rkP); }); row.append(b); L.append(row);
    if (R.sack === key) { const g = h('div', 'sk-row'); for (const [k, t] of Object.entries(why)) g.append(btn('fm-btn no', [t], () => { R.sack = null; send(k); })); L.append(g); } }
  function ranksApp(p) {   // Work Ranks: every workplace, its boss, the staff (the game makes the words)
    R.rkP = p || ''; const d = api.ranks(R.rkP), b = p ? frameApp(d.title, { light: true, back: ['Ranks', () => { R.sack = null; openApp('ranks'); }] }) : frameApp('Work Ranks', { light: true }); R.view.querySelector('h1').style.color = '#5b21b6'; rowsOf(d, b); }
  function postApp(k, name, p) {   // Hotel Job and Security Job: src/hoteljob.js and src/bouncer.js make the words
    const P = R.pj = R.pj || {}, q = P[k] = P[k] || { t: 0 }; q.p = p || ''; if (api[k + 'Ask'] && Date.now() - q.t > 5e3) { q.t = Date.now(); api[k + 'Ask'](); }
    (q.v = q.v || api[k]({ h, btn, R, toast: phToast, open: x => openApp(k, x), app: (a, x) => openApp(a, x) }))(q.p, (t, sub) => frameApp(t, sub ? { light: true, back: [name, () => openApp(k)] } : { light: true })); }
  function teachjobApp(p) {   // Teacher: your class, your pupils, every class and its pay (src/teach.js makes the words)
    R.tjP = p || ''; if (api.teachAsk && Date.now() - (R.tjT || 0) > 5e3) { R.tjT = Date.now(); api.teachAsk(); }
    (R.tjV = R.tjV || api.teachjob({ h, btn, R, toast: phToast, open: q => openApp('teachjob', q) }))(R.tjP, (t, sub) => frameApp(t, sub ? { light: true, back: ['Teacher', () => openApp('teachjob')] } : { light: true })); }
  function bankjobApp(p) {   // Bank Job: your desk, the 20 banks, every post and its pay (src/bankjob.js makes the words)
    R.bjP = p || ''; if (api.bankjobAsk && Date.now() - (R.bjT || 0) > 5e3) { R.bjT = Date.now(); api.bankjobAsk(); }
    (R.bjV = R.bjV || api.bankjob({ h, btn, R, toast: phToast, open: q => openApp('bankjob', q), app: (k, q) => openApp(k, q) }))(R.bjP, (t, sub) => frameApp(t, sub ? { light: true, back: ['Bank Job', () => openApp('bankjob')] } : { light: true })); }
  function megaApp(k) {   // Big Business: the huge companies (src/mega.js makes the words)
    R.mgK = k || ''; const d = api.mega(R.mgK), b = k ? frameApp(d.title, { light: true, back: ['Companies', () => openApp('mega')] }) : frameApp(d.title, { light: true }); R.view.querySelector('h1').style.color = '#8a5a00'; rowsOf(d, b); }
  function rowsOf(d, b) {
    if (d.hero) { const H = h('div', 'cb-hero wk'); H.append(h('small', null, d.hero[0]), h('b', null, d.hero[1]), h('small', null, d.hero[2])); if (d.hero[3] != null) { const bar = h('div', 'cb-bar'), i = h('i'); i.style.width = d.hero[3] + '%'; bar.append(i); H.append(bar); } b.append(H); }
    for (const sec of d.sections) { if (sec.h) b.append(h('div', 'iph-h', sec.h)); const L = h('div', 'iph-list');
      for (const r of sec.rows) { const row = h('div', 'iph-li' + (r.me ? ' mine' : '')), tx = h('div', 'tx'); tx.append(h('b', null, r.name), r.sub ? h('small', r.wrap ? 'wrap' : null, r.sub) : ''); row.append(tx); if (r.tag) row.append(h('span', 'rk-tag', r.tag));
        if (r.sack) { sackBtn(L, row, 'wk:' + r.sack, d.why, k => r.act(k)); continue; }
        if (r.btn) row.append(btn('fm-btn' + (r.off ? ' off' : ''), [r.btn], () => { if (r.off) return; if (r.open) openApp(r.open[0], r.open[1]); else r.act(); })); L.append(row); }
      b.append(L); } }
  function laptopApp() {   // Laptop: the yahoo story (the game makes the rows)
    const d = api.yahoo && api.yahoo(); const b = frameApp('Laptop', { light: true }); R.view.querySelector('h1').style.color = '#2b7de9';
    if (!d) { b.append(h('div', 'iph-note', 'Loading…')); return; }
    for (const sec of d.sections) { if (sec.h) b.append(h('div', 'iph-h', sec.h)); const L = h('div', 'iph-list');
      for (const r of sec.rows) { const row = h('div', 'iph-li'), tx = h('div', 'tx'); tx.append(h('b', null, r.name), r.sub ? h('small', null, r.sub) : ''); if (r.warn) tx.firstChild.style.color = '#d6336c'; row.append(tx);
        if (r.btn) { const bb = btn('fm-btn' + (r.off ? ' off' : ''), [r.btn], () => { if (r.off || !r.act) return; r.act(); setTimeout(() => { if (R.open && R.app === 'laptop') openApp('laptop'); }, 60); }); row.append(bb); }
        L.append(row); }
      b.append(L); } }
  // My Job: one big green card (what to do now), the work in three pictures, the tasks, the rank (the game gives the facts)
  function hustleApp() { const d = api.hustle && api.hustle(), b = frameApp('My Job', { light: true }), list = () => { const L = h('div', 'iph-list'); b.append(L); return L; }, again = () => { if (R.open && R.app === 'hustle') openApp('hustle'); };
    R.view.querySelector('h1').style.color = '#0f7a46'; if (!d) { b.append(h('div', 'iph-note', 'Loading…')); return; }
    const c = nowCard(true); if (c) { c.style.marginBottom = '4cqw'; b.append(c); }
    if (!d.job) { if (!c) b.append(btn('iph-btn', [d.pick.name], d.pick.act)); b.append(h('div', 'iph-note', d.pick.sub)); return; }
    if (d.today.length) for (const s of d.today) { if (s.h) b.append(h('div', 'iph-h', s.h)); jobRows(list(), s.rows, again); }
    b.append(h('div', 'iph-h', `How ${d.job.toLowerCase()} work goes`)); const g = h('div', 'mj-3'); d.how.forEach((q, i) => { const o = h('div'), ic = h('i'); ic.innerHTML = q.svg; o.append(h('u', null, String(i + 1)), ic, h('span', null, q.t)); g.append(o); }); b.append(g);
    if (d.tasks.length) { b.append(h('div', 'iph-h', 'Your first tasks')); const L = list(); for (const t of d.tasks) L.append(h('div', 'mj-t' + (t.done ? ' done' : t.now ? ' now' : ''), h('i', null, t.done ? '✓' : ''), h('span', null, t.t), t.sub ? h('em', null, t.sub) : null)); }
    else if (d.bonus) b.append(h('div', 'iph-note', `Finish today's work and get ${d.bonus} extra.`));
    const r = d.rank; b.append(h('div', 'iph-h', 'Your rank')); const K = h('div', 'mj-r', h('b', null, r.n)); K.append(h('small', null, r.pol ? 'Make arrests to rise.' : `${r.pay ? `Your pay is ${r.pay}% higher.` : 'Work more and your pay goes up.'}${r.set ? ` Your boys bring you ${r.set} every day.` : ''}`));
    if (r.next) { const q = h('div', 'br'), i = h('i'); i.style.width = Math.max(3, Math.min(100, Math.round((r.pts - r.from) / (r.of - r.from) * 100))) + '%'; q.append(i); K.append(q, h('small', null, `${r.pts} of ${r.of} ${r.u || 'points'} to become ${r.next}`)); } list().append(K);
    if (d.rows.length) jobRows(list(), d.rows, again); jobRows(list(), [d.pick], again); }
  function jobRows(L, rows, again) { for (const r of rows) { const row = h('div', 'iph-li'), tx = h('div', 'tx'); tx.append(h('b', null, r.name), r.sub ? h('small', null, r.sub) : ''); if (r.warn) tx.firstChild.style.color = '#0f7a46'; row.append(tx); if (r.btn) row.append(btn('fm-btn' + (r.off ? ' off' : ''), [r.btn], () => { if (r.off || !r.act) return; r.act(); setTimeout(again, 60); })); L.append(row); } }
  // ---------------------------------------------------------------- CBN: the Central Bank (apply, your position and pay, the Governor's desk)
  R.cbnDraft = R.cbnDraft || { letter: '', msg: {} };
  function cbnApp() {
    const b = frameApp('CBN Job', { light: true }); R.view.querySelector('h1').style.color = '#0b5d3b';
    const d = api.cbn ? api.cbn() : null, N = api.naira, ago2 = t => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
    if (!d || !d.signed) { b.append(h('div', 'cb-hero', null), h('div', 'iph-note', 'The Central Bank of Nigeria hires online players only. Sign in to apply for the best-paid job in Lagos.'));
      b.firstChild.append(h('small', null, 'Central Bank of Nigeria'), h('b', null, 'Careers'), h('small', null, 'Clerk to Governor · up to ₦5 billion a day'));
      const r = h('div', 'cb-row'); r.append(btn('fm-btn cb', ['Sign in'], () => api.openSignIn && api.openSignIn())); b.append(r); return; }
    const m = d.me; if (!m) { b.append(h('div', 'iph-note', 'Connecting to the CBN…')); return; }
    const hero = h('div', 'cb-hero'), R0 = m.ranks[m.rank], nx = m.ranks[m.rank + 1];
    if (m.on) { hero.append(h('small', null, m.isGov ? 'Governor\'s office · 20th floor' : m.k ? `Block ${'ABCDE'[m.b]} · desk ${m.k} · ${api.cbBlocks[m.b][1]}th floor` : 'Central Bank of Nigeria · your position'), h('b', null, m.title), h('small', null, `${N(R0[2] * (m.per || 1))} a full day · ${m.shifts} shifts worked · ${N(m.earned)} earned`));
      if (nx) { const bar = h('div', 'cb-bar'), i = h('i'); i.style.width = Math.min(100, Math.round((m.shifts - R0[1]) / Math.max(1, nx[1] - R0[1]) * 100)) + '%'; bar.append(i); hero.append(bar, h('small', null, `${Math.min(nx[1], m.shifts) - R0[1]} of ${nx[1] - R0[1]} shifts to ${nx[0]} (${N(nx[2] * (m.per || 1))} a day)${nx[3] ? ' · needs the Governor\'s approval' : ''}`)); } }
    else hero.append(h('small', null, 'Central Bank of Nigeria'), h('b', null, 'Careers'), h('small', null, 'The best-paid job in Lagos. Every worker here was a banker first.'));
    b.append(hero);
    b.append(h('div', 'iph-h', 'The Governor'));
    const gl = h('div', 'iph-list'), gr = h('div', 'iph-li'), gt = h('div', 'tx'); gt.append(h('b', null, m.gov ? `Governor ${m.gov}` : 'The seat is empty'), h('small', null, m.gov ? (m.isGov ? 'That is you. The letters come to your desk.' : 'Reads every application') : 'The Board reads the letters until a Deputy Governor takes the seat')); gr.append(gt); gl.append(gr); b.append(gl);
    if (m.on) {
      b.append(h('div', 'iph-note', m.today ? '✅ You have worked all your shifts today. Come back tomorrow.' : m.working ? '⏳ Your shift is running at your desk.' : (m.isGov ? '🏢 Go to the Central Bank and take the lift to your office, 20th floor. Today: ' : `🏢 Go to the Central Bank, take the lift to the ${m.k ? api.cbBlocks[m.b][1] : 8}th floor and follow the red arrows to desk ${m.k || ''}. Today: `) + (m.n || 0) + ' of ' + (m.per || 1) + ' shifts done.' + (m.cut ? ' You missed work: your pay is cut ' + Math.round(m.cut * 100) + '% today.' : '')));
      if (m.hold) { b.append(h('div', 'iph-note', `⚠️ Your pay is cut ${Math.round(m.hold * 100)}%: there is no school certificate in your file. Upload it to get your complete pay.`)); const r = h('div', 'cb-row'); r.append(btn('fm-btn cb', ['Upload certificate'], () => openApp('bankjob', 'cert'))); b.append(r); }
      if (api.dressLine && api.dressLine()) b.append(h('div', 'iph-note', api.dressLine()));
    } else {
      const job = (m.apps || []).find(a => a.k === 'job');
      if (job && job.st === 'wait') { b.append(h('div', 'iph-h', 'Your application')); const L = h('div', 'iph-list'), r = h('div', 'iph-li'), tx = h('div', 'tx'); tx.append(h('b', null, 'With the ' + (m.gov ? 'Governor' : 'Board')), h('small', null, 'Sent ' + ago2(job.t))); r.append(tx, h('span', 'cb-st wait', 'WAITING')); L.append(r); b.append(L); }
      else {
        if (job && job.st === 'no') { b.append(h('div', 'iph-h', 'Last application')); const L = h('div', 'iph-list'), r = h('div', 'iph-li'), tx = h('div', 'tx'); tx.append(h('b', null, `Rejected by ${job.by === 'The Board' ? 'the Board' : 'Governor ' + job.by}`), h('small', null, ago2(job.rt || job.t))); r.append(tx, h('span', 'cb-st no', 'NO')); L.append(r); b.append(L); if (job.msg) b.append(h('div', 'cb-letter', `“${job.msg}”`)); }
        if (m.may === 0) { b.append(h('div', 'iph-h', 'Bankers only'), h('div', 'iph-note', 'Start in a normal bank. Climb the 15 posts to Branch Manager and work 100 shifts. Then you can write your letter here and start as Clerk.')); const r = h('div', 'cb-row'); r.append(btn('fm-btn cb', ['Open Bank Job'], () => openApp('bankjob'))); b.append(r); }
        else if (m.paper === 0) { b.append(h('div', 'iph-h', 'Certificate first'), h('div', 'iph-note', 'The Central Bank reads your letter only when your school certificate is in your file. Finish school, then upload it in Bank Job.')); const r = h('div', 'cb-row'); r.append(btn('fm-btn cb', ['Upload certificate'], () => openApp('bankjob', 'cert'))); b.append(r); }
        else {
        b.append(h('div', 'iph-h', 'Apply: why do you want to work with us?'));
        const ta = h('textarea', 'cb-ta'); ta.dataset.k = 'me'; ta.maxLength = m.letter[1]; ta.placeholder = 'Dear Governor,\n\nTell us who you are, what you can do, and why you want to work at the Central Bank of Nigeria…'; ta.value = R.cbnDraft.letter;
        const cnt = h('div', 'cb-cnt'), upd = () => { R.cbnDraft.letter = ta.value; cnt.textContent = `${ta.value.trim().length} / ${m.letter[1]} (at least ${m.letter[0]})`; }; upd();
        ta.addEventListener('input', upd); ta.addEventListener('keydown', e => e.stopPropagation()); ta.addEventListener('focus', () => api.typing && api.typing(true));
        const r = h('div', 'cb-row'); r.append(btn('fm-btn cb', ['Send application'], () => { const L2 = ta.value.trim(); if (L2.length < m.letter[0]) { phToast(`At least ${m.letter[0]} characters`); return; } api.cbnSend({ a: 'apply', letter: L2 }); }));
        b.append(ta, cnt, r); }
      }
    }
    if (m.isGov) {
      b.append(h('div', 'iph-h', `On your desk (${(m.queue || []).length})`));
      if (!(m.queue || []).length) b.append(h('div', 'iph-note', 'No letters waiting.'));
      for (const a of m.queue || []) {
        const L = h('div', 'iph-list'), r = h('div', 'iph-li'), tx = h('div', 'tx'); tx.append(h('b', null, a.k === 'promo' ? `${a.n} · promotion to ${m.ranks[a.r][0]}` : `${a.n} · job application`), h('small', null, ago2(a.t))); r.append(tx); L.append(r); b.append(L);
        b.append(h('div', 'cb-letter', a.letter));
        const ta = h('textarea', 'cb-ta sm'); ta.dataset.k = a.id; ta.maxLength = 400; ta.placeholder = 'A message for them (optional)'; ta.value = R.cbnDraft.msg[a.id] || ''; ta.addEventListener('input', () => { R.cbnDraft.msg[a.id] = ta.value; }); ta.addEventListener('keydown', e => e.stopPropagation()); ta.addEventListener('focus', () => api.typing && api.typing(true));
        const row = h('div', 'cb-row'); row.append(btn('fm-btn cb', ['Accept'], () => { api.cbnSend({ a: 'decide', id: a.id, yes: true, msg: ta.value }); delete R.cbnDraft.msg[a.id]; }), btn('fm-btn no', ['Reject'], () => { api.cbnSend({ a: 'decide', id: a.id, yes: false, msg: ta.value }); delete R.cbnDraft.msg[a.id]; }));
        b.append(ta, row);
      }
    }
    const msgs = (m.apps || []).filter(a => a.msg && a.st !== 'wait');
    if (msgs.length && m.on) { b.append(h('div', 'iph-h', 'Messages from the top')); for (const a of msgs.slice(0, 3)) b.append(h('div', 'cb-letter', `“${a.msg}” — ${a.by === 'The Board' ? 'the Board' : 'Governor ' + a.by}`)); }
    b.append(h('div', 'iph-h', `Positions and pay for a full day (${m.per || 1} shifts)`));
    const PL = h('div', 'iph-list'); m.ranks.forEach(([n, sh, pay, ap], i) => { const r = h('div', 'iph-li' + (m.on && i === m.rank ? ' mine' : '')), tx = h('div', 'tx'); tx.append(h('b', null, (m.on && i === m.rank ? '▶ ' : '') + n), h('small', null, `${i === 7 ? 'One seat · ' : ''}${sh} shifts${ap ? ' · Governor\'s approval' : ''}`)); r.append(tx, h('span', 'rt', N(pay * (m.per || 1)))); PL.append(r); }); b.append(PL);
    if (m.on && (m.crew || []).length) { b.append(h('div', 'iph-h', `Your block · ${m.crew.length} of 24 desks`)); const CL = h('div', 'iph-list'); m.crew.forEach((q, i) => { const r = h('div', 'iph-li' + (q.k === m.k ? ' mine' : '')), tx = h('div', 'tx'); tx.append(h('b', null, (q.on ? '🟢 ' : '') + q.n), h('small', null, `${m.ranks[q.r][0]} · desk ${q.k}${i ? '' : ' · head of block'}`)); r.append(tx); CL.append(r); }); b.append(CL); }
    if (m.took) { b.append(h('div', 'iph-h', `Desks · ${m.took.reduce((a, c) => a + c, 0)} of ${m.took.length * 24} taken`)); const BL = h('div', 'iph-list'); m.took.forEach((n, i) => { const r = h('div', 'iph-li' + (m.on && i === m.b ? ' mine' : '')), tx = h('div', 'tx'); tx.append(h('b', null, `Block ${'ABCDE'[i]} · ${api.cbBlocks[i][0]}`), h('small', null, `${api.cbBlocks[i][1]}th floor`)); r.append(tx, h('span', 'rt', `${n} of 24`)); BL.append(r); }); b.append(BL); }
    if ((m.staff || []).length) { b.append(h('div', 'iph-h', 'The staff')); const SL = h('div', 'iph-list'); for (const s2 of m.staff) { const r = h('div', 'iph-li'), tx = h('div', 'tx'); tx.append(h('b', null, (s2.on ? '🟢 ' : '') + s2.n), h('small', null, `${m.ranks[s2.r][0]} · ${s2.s} shifts`)); r.append(tx); if (s2.can) sackBtn(SL, r, 'cbn:' + s2.n, api.sackWhy(), k => api.cbnSend({ a: 'sack', n: s2.n, why: k })); else SL.append(r); } b.append(SL); }
    if (m.on && !m.isGov) { const r = h('div', 'cb-row'); r.append(btn('fm-btn off', ['Resign'], () => { if (R.cbnSure) { api.cbnSend({ a: 'resign' }); R.cbnSure = 0; } else { R.cbnSure = 1; phToast('Tap again to resign'); setTimeout(() => { R.cbnSure = 0; }, 3000); } })); b.append(r); }
  }
  function workApp() { const b = frameApp('Deliveries'); b.id = 'phBody'; b.style.paddingTop = '0'; R.view.querySelector('h1').style.color = '#1fcf8a'; api.workUI(); }

  // ---------------------------------------------------------------- Gist: the Lagos social feed
  const fill = s => s.replace(/\{(\w+)\}/g, (m, k) => {
    if (k === 'n') return (Math.round(rr(18, 45)) * 1000).toLocaleString('en-NG');
    const L = api.names(k); return L && L.length ? pick(L) : 'Mushin'; });
  function npcPost(tpl, extra = {}, t = Date.now()) {
    const [hh, txt, em, cap] = tpl; const p = { id: 'p' + Math.random().toString(36).slice(2, 9), h: hh, t, text: fill(txt), likes: Math.round(rr(4, 380)), cm: [], liked: false, ...extra };
    if (em) p.card = { e: em, bg: pick(CARDBG), cap: cap ? fill(cap) : '' };
    const n = Math.floor(rr(0, 3.2)); for (let i = 0; i < n; i++) p.cm.push({ h: pick(FOLK).h, t: pick(CMTS) });
    p.cmN = p.cm.length + Math.floor(rr(0, 14)); return p;
  }
  function moodKeys() { const hr = api.hour(), w = (api.weather() || '').toLowerCase(), k = ['traffic', 'food', 'market', 'vibes', 'vibes', 'nepa', 'police', 'hotel'];
    if (/rain|storm/.test(w)) k.push('rain', 'rain'); else if (hr > 10 && hr < 17) k.push('sun'); if (hr > 19 || hr < 3) k.push('night', 'night'); return k; }
  function seedFeed() { if (R.seeded) return; R.seeded = true; const now = Date.now(), keys = moodKeys();
    for (let i = 0; i < 14; i++) R.feed.push(npcPost(pick(POSTS[pick(keys)]), {}, now - (i * rr(4, 22) + rr(1, 5)) * 60000)); }
  function feedAll() { S.mine.forEach(p => { p.h = 'me'; }); return [...R.feed, ...S.mine].sort((a, b) => b.t - a.t); }
  const meP = () => ({ n: S.name || api.playerName() || 'You', c: '#0a84ff', e: '🙂', h: 'me' });
  function postEl(p, full) {
    const u = p.h === 'me' ? meP() : who(p.h), el = h('div', 'gx-post'), hd = h('div', 'gx-hd'), nm = h('b', null, u.n); if (u.v) nm.append(h('span', 'gx-v', '✓'));
    const meta = h('div'); meta.append(nm, h('small', null, `@${p.h === 'me' ? (S.name || 'you').toLowerCase().replace(/\W+/g, '_') : p.h} · ${ago(p.t)}${p.where ? ' · ' + p.where : ''}`)); hd.append(av(u), meta); el.append(hd);
    if (p.text) el.append(h('p', 'gx-tx', p.text));
    if (p.img || p.card) { const m = h('div', 'gx-media'); if (p.img) { const ph = S.photos.find(q => q.id === p.img); const im = h('img'); im.alt = 'photo'; im.src = ph ? ph.src : ''; m.append(im); } else { m.style.background = p.card.bg; m.append(p.card.e); if (p.card.cap) m.append(h('em', null, p.card.cap)); } el.append(m); }
    const acts = h('div', 'gx-acts'), lk = btn(p.liked ? 'liked' : '', [p.liked ? '♥' : '♡', ' ', String(p.likes)], () => { p.liked = !p.liked; p.likes += p.liked ? 1 : -1; if (p.h === 'me') save(); lk.className = p.liked ? 'liked' : ''; lk.textContent = (p.liked ? '♥ ' : '♡ ') + p.likes; }, 'Like');
    acts.append(lk, btn('', ['💬 ', String(p.cmN ?? p.cm.length)], () => openApp('gist', { post: p.id }), 'Comments'), btn('', ['↗'], () => phToast('Link don copy ✓'), 'Share')); el.append(acts);
    for (const c of (full ? p.cm : p.cm.slice(0, 2))) { const cu = c.h === 'me' ? meP() : who(c.h), d = h('p', 'gx-cm'); d.append(h('b', null, cu.n), c.t); el.append(d); }
    if (!full && p.cm.length > 2) el.append(btn('gx-cm', [`View all ${p.cm.length} comments`], () => openApp('gist', { post: p.id })));
    return el;
  }
  function findPost(id) { return R.feed.find(p => p.id === id) || S.mine.find(p => p.id === id); }
  // Parties: a player opens their house to everybody; invitations from friends; and (at home) opening your own
  function partyPage(b) {
    const P = api.party && api.party(), s = P && P.st(); if (!s || !s.on) { b.append(h('div', 'iph-note', 'Play online to see house parties and visit your friends.'), btn('iph-btn', ['Play online'], () => api.openOnline())); return; }
    const row = (e, t, sub, acts) => { const r = h('div', 'gx-around'), d = h('div'); d.style.flex = '1'; d.append(h('b', null, t), h('small', null, sub)); r.append(h('i', null, e), d); for (const [l, f, c] of acts) { const q = btn('', [l], f); q.style.cssText = `padding:2.2cqw 3.2cqw;border-radius:3cqw;font-weight:700;font-size:3.4cqw;color:#fff!important;background:${c || '#0a84ff'};min-height:9cqw`; r.append(q); } b.append(r); }, hd = t => { const p = h('div', 'iph-note', t); p.style.cssText = 'font-weight:800;opacity:.95;text-align:left;margin:3cqw 0 1.6cqw'; b.append(p); }, adr = p => p.l + (p.e ? ' · ' + p.e : ''), again = () => setTimeout(() => { if (R.open && R.app === 'gist' && R.gistTab === 'party') openApp('gist'); }, 700);
    const mine = s.pt.find(p => p.n === s.me);
    if (mine) { hd('Your party'); row('🎉', mine.ti, `${adr(mine)} · ${mine.c} inside · ${Math.max(1, Math.round(mine.till / 60))} min left`, [['Close', () => { P.end(); again(); }, '#ff3b30']]); }
    else if (s.here) { const rs = s.here.k === 'resto'; hd(rs ? 'Open your restaurant to everybody' : 'Open your house to everybody'); const i = h('input', 'iph-in'); i.placeholder = rs ? 'Name it (Grand opening, Birthday…)' : 'Name your party (Owambe, Birthday…)'; i.maxLength = 40; i.addEventListener('keydown', e => e.stopPropagation()); b.append(i, btn('iph-btn', ['🎉 Post an open party'], () => { P.open(i.value.trim()); again(); }), h('div', 'iph-note', rs ? 'Everybody can come in and buy food for one hour, while you are inside. You can send anybody out.' : `Everybody will see ${adr(s.here)}. Security will let them in for one hour. You can send anybody out.`)); }
    else b.append(h('div', 'iph-note', s.houses.length ? 'Want to throw a party? Go inside your house and open this page.' : 'Get your own house first, then you can throw a party.'));
    if (s.guests.length) { hd(s.here && s.here.k === 'resto' ? 'In your restaurant now' : 'In your house now'); for (const n of s.guests) row('🙋🏾', n, 'inside', [['Send out', () => { P.kick(n); again(); }, '#6b7077']]); }
    const pt = s.pt.filter(p => p.n !== s.me); hd('Parties now'); if (!pt.length) b.append(h('div', 'iph-note', 'No party now. Check back later.')); for (const p of pt) row('🎉', p.ti, `${p.n} · ${adr(p)} · ${p.c} inside`, [['Go', () => { P.way(p); phToast('The map don show the way ✓'); }]]);
    if (s.inv.length) { hd('Friends who invite you'); for (const p of s.inv) row('🏠', p.n, `${adr(p)}${p.hm ? ' · at home now' : ' · not home yet'}`, [['Go', () => { P.way(p); phToast('The map don show the way ✓'); }]]); }
    if (s.houses.length) { const F = s.friends.filter(f => f.on); hd('Invite a friend to your house'); if (!F.length) b.append(h('div', 'iph-note', 'No friend is online now.')); for (const f of F) { const on = s.sent.includes(f.n); row('👤', f.n, on ? 'invited: security has their name' : 'online', [[on ? 'Cancel' : 'Invite', () => { on ? P.uninvite(f.n) : P.invite(f.n); again(); }, on ? '#6b7077' : '#1f9d57']]); } }
  }
  function gistApp(arg = {}) {
    seedFeed(); R.badge.gist = 0; setBadges();
    if (arg.post) { const p = findPost(arg.post); const b = frameApp('Post', { back: ['Gist', () => openApp('gist')] }); if (!p) return; b.append(postEl(p, true));
      const inp = h('input', 'iph-in'); inp.placeholder = 'Add a comment…'; inp.maxLength = 120; inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') send(inp.value); });
      const chips = h('div', 'iph-chips'); ['😂😂', 'Na wa o', 'E choke! 🔥', 'Where exactly?', 'God abeg 🙏'].forEach(t => chips.append(btn('', [t], () => send(t))));
      const send = t => { t = (t || '').trim(); if (!t) return; p.cm.push({ h: 'me', t }); p.cmN = (p.cmN || 0) + 1; if (p.h === 'me') save(); openApp('gist', { post: p.id }); if (p.h !== 'me' && Math.random() < .6) setTimeout(() => { p.cm.push({ h: p.h, t: pick(['😂 you sabi', 'Thank you o', 'True!', 'Abeg no vex', 'You dey there too?']) }); p.cmN++; if (R.app === 'gist') openApp('gist', { post: p.id }); }, rr(4000, 9000)); };
      b.append(chips, inp); return; }
    if (arg.compose) return compose(arg.compose);
    const b = frameApp('Gist', { right: btn('iph-act', ['＋'], () => compose(), 'New post') });
    const seg = h('div', 'iph-seg'); seg.dataset.g = 'gisttabs'; [['feed', 'For you'], ['around', 'Around you'], ['party', '🎉 Parties'], ['me', 'My profile']].forEach(([k, l]) => seg.append(btn(R.gistTab === k ? 'on' : '', [l], () => { R.gistTab = k; openApp('gist'); })));
    b.append(seg);
    if (R.gistTab === 'feed') feedAll().slice(0, 40).forEach(p => b.append(postEl(p)));
    else if (R.gistTab === 'party') partyPage(b);
    else if (R.gistTab === 'around') { const L = api.around(); b.append(h('div', 'iph-note', `Wetin dey happen near ${api.where()}`)); if (!L.length) b.append(h('div', 'iph-note', 'Everywhere calm for now. Check back small time.'));
      for (const a of L) { const r = h('div', 'gx-around'), t = h('div'); t.append(h('b', null, a.text), h('small', null, a.sub || '')); r.append(h('i', null, a.icon || '📍'), t); b.append(r); } }
    else { const me = meP(), top = h('div', 'gx-around'); top.append(av(me, '16cqw')); const t = h('div'); t.append(h('b', null, me.n), h('small', null, `${S.followers} followers · ${S.mine.length} posts`)); top.append(t); b.append(top); if (api.integ) api.integ(b);
      b.append(btn('iph-btn', ['New post'], () => compose()));
      if (!S.mine.length) b.append(h('div', 'iph-note', 'You never post anything. Snap something with Camera and share am!'));
      S.mine.slice().sort((a, c) => c.t - a.t).forEach(p => { p.h = 'me'; b.append(postEl(p)); }); }
    const fab = btn('gx-new', ['＋'], () => compose(), 'New post'); fab.dataset.g = 'gistnew'; R.view.append(fab); api.guide && api.guide('gist');
  }
  function compose(photoId) {
    const b = frameApp('New post', { back: ['Cancel', () => openApp('gist')] }); let sel = photoId || (S.photos[0] && S.photos[0].id) || null;
    const prev = h('div', 'gx-media'); prev.style.aspectRatio = '4/3'; const showSel = () => { prev.textContent = ''; const ph = S.photos.find(p => p.id === sel); if (ph) { const im = h('img'); im.src = ph.src; im.alt = 'photo'; prev.append(im); } else { prev.style.background = '#1c1c1e'; prev.style.fontSize = '4cqw'; prev.append(h('span', null, 'No photo. Pick one below or post only text.')); } };
    showSel(); b.append(prev);
    if (S.photos.length) { const g = h('div', 'px-grid'); g.style.margin = '0 0 3cqw'; S.photos.slice(0, 9).forEach(p => { const im = h('img'); im.src = p.src; im.alt = ''; g.append(btn('', [im], () => { sel = p.id; showSel(); })); }); b.append(g); }
    else b.append(btn('iph-btn gray', ['📷 Snap a photo first'], () => openCamera()));
    const inp = h('input', 'iph-in'); inp.placeholder = 'Wetin dey your mind?'; inp.maxLength = 160; inp.addEventListener('keydown', e => e.stopPropagation());
    const chips = h('div', 'iph-chips'); ['Mushin to the world 🌍', 'Lagos life 🔥', 'Who dey here? 😂', 'Correct vibes only', 'Na my area be this'].forEach(t => chips.append(btn('', [t], () => { inp.value = t; })));
    b.append(inp, chips, btn('iph-btn', ['Post'], () => {
      const text = inp.value.trim(); if (!text && !sel) { phToast('Write something or pick a photo'); return; }
      const p = { id: 'm' + Date.now().toString(36), h: 'me', t: Date.now(), text, img: sel, likes: 0, cm: [], cmN: 0, where: api.where() }; S.mine.push(p); if (S.mine.length > 30) S.mine.shift(); save();
      R.gistTab = 'me'; openApp('gist'); phToast('Your post don land ✓'); reactTo(p); }));
  }
  function reactTo(p) {   // people like and comment on your post over the next minutes; you get followers
    const total = Math.round(rr(.15, .6) * S.followers + rr(3, 18) + (p.img ? 10 : 0)); let given = 0;
    const step = () => { if (given >= total) return; const k = Math.min(total - given, Math.ceil(rr(1, total / 4 + 1))); given += k; const q = S.mine.find(x => x.id === p.id); if (!q) return; q.likes += k;
      if (Math.random() < .55) { const u = pick(FOLK); q.cm.push({ h: u.h, t: pick(MYCMTS) }); q.cmN = q.cm.length; notify('gist', `@${u.h}`, `commented: ${q.cm[q.cm.length - 1].t}`); }
      else notify('gist', 'Gist', `${k} people like your post`, true);
      if (Math.random() < .5) S.followers += Math.ceil(rr(1, 5)); save(); if (R.app === 'gist' && R.gistTab === 'me' && !R.call) openApp('gist'); setTimeout(step, rr(9000, 26000)); };
    setTimeout(step, rr(5000, 12000));
  }
  let nextPost = Date.now() + rr(40000, 80000);
  function tickGist() { if (Date.now() < nextPost) return; nextPost = Date.now() + rr(55000, 120000); seedFeed(); const p = npcPost(pick(POSTS[pick(moodKeys())])); R.feed.unshift(p); if (R.feed.length > 60) R.feed.pop(); notify('gist', '@' + p.h, p.text, true); }
  // something happened in the game: people post about it a little later
  const evLast = {};
  function gistEvent(kind, d = {}) { const L = EVENTS[kind]; if (!L || (evLast[kind] && Date.now() - evLast[kind] < 45000)) return; evLast[kind] = Date.now(); seedFeed();
    setTimeout(() => { const tpl = pick(L), place = d.place || api.where(), area = d.area || place; const p = npcPost([tpl[0], tpl[1].replace('{place}', place).replace('{area}', area).replace('{what}', d.what || 'food'), tpl[2], tpl[3]]); p.likes = Math.round(rr(20, 600)); R.feed.unshift(p); notify('gist', '@' + p.h, p.text); }, rr(6000, 18000)); }

  // ---------------------------------------------------------------- Messages
  const TH0 = () => [
    { id: 'mama', n: 'Mama', c: '#e91e63', e: '👩🏾', m: [{ t: Date.now() - 3600e3, x: 'Where you dey? Buy bread come house when you dey come.' }, { t: Date.now() - 3500e3, x: 'And no follow bad friends for that Mushin o!' }], unread: 2, rep: ['Ok Mama', 'I dey come now', 'I don chop'], ans: ['God bless you my pikin', 'Ehen, make you hurry', 'Ok o. Take care'] },
    { id: 'chidi', n: 'Chidi (Paddy)', c: '#27ae60', e: '🧑🏾', m: [{ t: Date.now() - 7200e3, x: 'Bros, you go come club tonight? 🎉' }], unread: 1, rep: ['I dey come', 'I no fit today', 'Which club?'], ans: ['Correct! 🔥', 'Ah you dey whine me 😂', 'The one wey dey Mushin na. Na there we dey'] },
    { id: 'bank', n: 'Bank', c: '#0f9b58', e: '🏦', m: [{ t: Date.now() - 86400e3, x: 'Welcome to mobile banking. Your money dey safe with us.' }], unread: 0, rep: [] },
    { id: 'oyaride', n: 'Naija Ride', c: '#f2b705', e: '🚕', m: [{ t: Date.now() - 86400e3 * 2, x: 'Thanks for joining Naija Ride! Book car or okada anytime from the app.' }], unread: 0, rep: [] },
  ];
  if (!S.threads) S.threads = TH0();
  R.badge.msg = S.threads.reduce((a, t) => a + (t.unread || 0), 0);
  function thread(id, n, c, e) { let t = S.threads.find(x => x.id === id); if (!t) { t = { id, n, c, e, m: [], unread: 0, rep: [] }; S.threads.unshift(t); } else if (id === 'bank') { t.n = n; t.c = c; } return t; }
  function sms(id, n, c, e, x) { const t = thread(id, n, c, e); t.m.push({ t: Date.now(), x }); if (t.m.length > 40) t.m.shift(); S.threads = [t, ...S.threads.filter(q => q !== t)];
    if (R.app === 'msg' && R.thread === id) openApp('msg', id); else { t.unread = (t.unread || 0) + 1; R.badge.msg++; notify('msg', n, x); } save(); }
  const dmKey = () => JSON.stringify(api.chats ? api.chats().map(c => [c.n, c.m, c.un]) : []);
  function msgApp(id) {
    if (id) { const t = S.threads.find(x => x.id === id); R.thread = id; if (!t) return; R.badge.msg = Math.max(0, R.badge.msg - (t.unread || 0)); t.unread = 0; save(); setBadges();
      const b = frameApp(t.n, { back: ['Back', () => { R.thread = null; openApp('msg'); }] }), th = h('div', 'mx-th');
      let last = 0; for (const m of t.m) { if (m.t - last > 1800e3) th.append(h('div', 'mx-t', new Date(m.t).toLocaleString('en-NG', { weekday: 'short', hour: '2-digit', minute: '2-digit' }))); last = m.t; th.append(h('div', 'mx-b ' + (m.me ? 'me' : 'them'), m.x)); }
      if (id === 'hustle' && api.goal && api.goal()) th.append(btn('mx-go', ['Show me what to do'], () => api.goalGo()));
      b.append(th); if (t.rep && t.rep.length) { const ch = h('div', 'iph-chips'); t.rep.forEach((r, i) => ch.append(btn('', [r], () => { t.m.push({ t: Date.now(), x: r, me: 1 }); save(); openApp('msg', id); if (t.ans) setTimeout(() => sms(t.id, t.n, t.c, t.e, t.ans[i] || pick(t.ans)), rr(2500, 6000)); }))); b.append(ch); }
      setTimeout(() => { b.scrollTop = b.scrollHeight; }, 30); return; }
    R.thread = null; const b = frameApp('Messages'), L = h('div', 'iph-list'); R.dmK = dmKey();
    if (api.online && api.online()) {   // the real players you chat with (src/people.js); a tap opens the chat
      b.append(h('div', 'iph-h', 'Players')); const Q = h('div', 'iph-list');
      for (const c of api.chats()) { const r = btn('iph-li', [], () => (c.g ? api.chat('gchat', c.g) : api.chat('chat', c.n))), tx = h('div', 'tx'); tx.append(h('b', null, c.n), h('small', null, (c.me ? 'You: ' : '') + c.m)); r.append(av({ e: c.n[0].toUpperCase(), c: c.g ? '#7c4dff' : '#1f9d57', n: c.n }), tx, h('span', 'rt', ago(c.t))); if (c.un) { const g = h('span', 'iph-badge', c.un); g.style.position = 'static'; r.append(g); } Q.append(r); }
      const f = btn('iph-li', [], () => api.chat('near')), ft = h('div', 'tx'); ft.append(h('b', null, 'People near me'), h('small', null, 'Say hi to real players around you')); f.append(av({ e: '+', c: '#0a84ff', n: '' }), ft, h('span', 'rt', '›')); Q.append(f); b.append(Q, h('div', 'iph-h', 'Lagos people'));
    }
    for (const t of S.threads) { const last = t.m[t.m.length - 1]; const r = btn('iph-li', [], () => openApp('msg', t.id)), tx = h('div', 'tx'); tx.append(h('b', null, t.n), h('small', null, !last ? '' : last.x.length > 64 ? last.x.slice(0, 62).trim() + '…' : last.x)); r.append(av(t), tx, h('span', 'rt', last ? ago(last.t) : '')); if (t.unread) r.append(h('span', 'iph-badge', t.unread)); r.lastChild.style && (r.lastChild.style.position = 'static'); L.append(r); }
    b.append(L);
  }

  // ---------------------------------------------------------------- Phone: contacts, recents, keypad, calls
  function phoneApp() {
    const b = frameApp('Phone'), seg = h('div', 'iph-seg'); [['contacts', 'Contacts'], ['recents', 'Recents'], ['keypad', 'Keypad']].forEach(([k, l]) => seg.append(btn(R.phoneTab === k ? 'on' : '', [l], () => { R.phoneTab = k; openApp('phone'); }))); b.append(seg);
    if (R.phoneTab === 'contacts') { const sos = btn('iph-btn red', ['🚨  Call police (112)'], () => startCall(CONTACTS.find(c => c.police))); b.append(sos); const L = h('div', 'iph-list');
      for (const c of CONTACTS) { const r = btn('iph-li', [], () => startCall(c)), tx = h('div', 'tx'); tx.append(h('b', null, c.n), h('small', null, c.num)); r.append(av(c), tx, h('span', 'rt', '📞')); L.append(r); } b.append(L); }
    else if (R.phoneTab === 'recents') { if (!S.recents.length) b.append(h('div', 'iph-note', 'No calls yet.')); const L = h('div', 'iph-list');
      for (const r0 of S.recents.slice(0, 20)) { const c = CONTACTS.find(c => c.id === r0.id) || { n: r0.num, c: '#555', e: '📞', num: r0.num }; const r = btn('iph-li', [], () => startCall(c.id ? c : { n: r0.num, num: r0.num, c: '#555', e: '📞', unknown: true })), tx = h('div', 'tx'); tx.append(h('b', null, c.n), h('small', null, r0.out ? 'Outgoing' : 'Missed')); r.append(av(c), tx, h('span', 'rt', ago(r0.t))); L.append(r); } if (L.children.length) b.append(L); }
    else { const num = h('div', 'kp-num', R.dial || ' '), kp = h('div', 'kp'), sub = { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ', 0: '+' };
      for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']) kp.append(btn('', [k, sub[k] ? h('small', null, sub[k]) : null], () => { if (R.dial.length < 14) R.dial += k; num.textContent = R.dial; api.beep && api.beep(700 + (+k || 5) * 40, .08); }));
      kp.append(h('span'), btn('call', [ICONS.phone[2] ? (() => { const s = h('span'); s.innerHTML = ICONS.phone[2]; s.firstChild.style.width = '45%'; return s; })() : '📞'], () => { const d = R.dial.replace(/\D/g, ''); if (!d) return; const c = /^(112|199|767|911)$/.test(d) ? CONTACTS.find(c => c.police) : CONTACTS.find(c => c.num.replace(/\D/g, '') === d) || { n: R.dial, num: R.dial, c: '#555', e: '📞', unknown: true }; R.dial = ''; startCall(c); }, 'Call'), btn('', ['⌫'], () => { R.dial = R.dial.slice(0, -1); num.textContent = R.dial || ' '; }, 'Delete'));
      b.append(num, kp); }
  }
  function startCall(c) {
    endCall(true); S.recents.unshift({ id: c.id || null, num: c.num, t: Date.now(), out: 1 }); S.recents.length = Math.min(S.recents.length, 30); save();
    const box = h('div', 'cx'), status = h('p', 's', 'calling…'), say = h('div', 'cx-say'), ch = h('div', 'cx-ch');
    const end = btn('cx-end', [], () => endCall(), 'End call'); end.innerHTML = SV('<path d="M3 15.5c5-4.6 13-4.6 18 0l-2.4 2.4-3.6-1.6v-2.6a12 12 0 0 0-6 0v2.6l-3.6 1.6z" fill="#fff" stroke="none"/>');
    box.append(av(c), h('h2', null, c.n), status, say, ch, end); scr.append(box);
    isl.classList.add('wide'); isl.textContent = '📞 ' + c.n;
    const C = R.call = { c, box, status, say, ch, t0: 0, timers: [], on: true }; syncNav();
    const later = (ms, fn) => { const id = setTimeout(() => { if (R.call === C) fn(); }, ms); C.timers.push(id); };
    const line = (txt, me) => { const d = h('div', me ? 'me' : null, txt); say.append(d); say.scrollTop = say.scrollHeight; };
    const ring = n => { for (let i = 0; i < n; i++) later(i * 1600, () => api.beep && api.beep(425, .5, .25)); };
    const choose = (opts) => { ch.textContent = ''; for (const [l, fn] of opts) ch.append(btn('', [l], () => { ch.textContent = ''; fn(); })); };
    const timer = () => { C.t0 = Date.now(); const tk = () => { if (R.call !== C) return; const s = Math.floor((Date.now() - C.t0) / 1000); status.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; later(500, tk); }; tk(); };
    if (c.unknown) { ring(2); later(3300, () => { status.textContent = 'not reachable'; line('The number you are trying to call is not reachable at the moment. Please try again later.'); later(4800, () => endCall()); }); return; }
    if (c.police) { ring(1); later(1500, () => { timer(); line('112 Emergency. Wetin happen?');
      const where = kind => { line(kind, true); later(900, () => { line('Where e dey happen?'); const near = api.nearPlaces(5);
        choose([[`📍 Here (${api.where()})`, () => send(null, kind)], ...near.map(p => [`${p.name} · ${p.dist}`, () => send(p, kind)]), ['Another place…', () => more(kind)]]); }); };
      const more = kind => { ch.textContent = ''; const inp = h('input', 'iph-in'); inp.placeholder = 'Type the place name'; inp.addEventListener('keydown', e => e.stopPropagation()); const L = h('div', 'cx-ch');
        const fillL = () => { L.textContent = ''; api.searchPlaces(inp.value, 6).forEach(p => L.append(btn('', [`${p.name} · ${p.dist}`], () => { ch.textContent = ''; send(p, kind); }))); };
        inp.addEventListener('input', fillL); ch.append(inp, L); fillL(); setTimeout(() => inp.focus(), 50); };
      const send = (p, kind) => { line(p ? p.name : 'For where I dey now', true); const r = api.callPolice(p, kind);
        later(1200, () => { if (r && r.ok) { line(`Okay. Our men dey come ${p ? p.name : 'your side'} now now. Dem go reach in about ${r.eta}.`); later(2200, () => line('Stay safe. No go near trouble.')); later(4800, () => endCall()); sms('police', 'Police 112', '#1a3a6b', '👮', `Your report don reach us. Patrol team don move go ${p ? p.name : r.where}. Ref: LAG-${Math.floor(rr(10000, 99999))}`); gistEvent('police', { place: p ? p.name : r.where }); }
          else { line(r && r.msg ? r.msg : 'All our vans dey another place now. We go come as soon as we fit.'); later(3500, () => endCall()); } }); };
      later(900, () => choose([['🥊 Fight / people dey fight', () => where('Fight dey happen')], ['🔫 Robbery or gun', () => where('Robbery! Dem get gun')], ['🚗 Accident', () => where('Accident happen')], ['👀 Suspicious people', () => where('Some people dey do somehow')]])); }); return; }
    ring(1 + Math.floor(Math.random() * 2)); const L = pick(c.lines);
    later(1600 + Math.random() * 1500, () => { timer(); let t = 0; L.forEach((x, i) => later(t += 1100 + x.length * 38, () => line(x)));
      if (c.den) later(t + 600, () => { const p = api.denPlace && api.denPlace(); if (p) { api.setDest(p); line('(Oga Shege don send you location. Check your map.)', true); } });
      if (c.place) later(t + 600, () => { const p = api.searchPlaces(c.place, 1)[0]; if (p) { choose([['📍 Show me the way', () => { api.setDest(p); line('Okay, I dey come.', true); later(1200, () => endCall()); }], ['Bye', () => endCall()]]); } });
      later(t + (c.place ? 9000 : 2600), () => endCall()); });
  }
  function endCall(quiet) { const C = R.call; if (!C) return; R.call = null; syncNav(); C.timers.forEach(clearTimeout); isl.classList.remove('wide'); isl.textContent = ''; if (quiet) { C.box.remove(); return; } C.status.textContent = 'call ended'; setTimeout(() => C.box.remove(), 700); }

  // ---------------------------------------------------------------- Camera and Photos
  const camui = h('div', 'camui'); camui.hidden = true; const grid = h('div', 'g');
  const top = h('div', 'top'), modes = h('div', 'modes'), mPhoto = btn('on', ['PHOTO'], () => setSelfie(false)), mSelfie = btn('', ['SELFIE'], () => setSelfie(true)); modes.append(mPhoto, mSelfie);
  top.append(btn('rnd', ['✕'], () => closeCamera(), 'Close camera'), modes, h('span', 'zoom', '1×'));
  const cside = h('div', 'side'), thumb = btn('thumb', [], () => { closeCamera(); api.reopen(); openApp('photos'); }, 'Your photos'), shut = btn('shut', [], () => shoot(), 'Take photo'), flip = btn('rnd', ['🔄'], () => setSelfie(!R.selfie), 'Selfie camera');
  shut.dataset.g = 'shutter'; modes.dataset.g = 'modes'; cside.append(flip, shut, thumb); camui.append(grid, top, cside);
  (document.querySelector('.hud') || document.body).append(camui);
  function setThumb() { thumb.textContent = ''; const p = S.photos[0]; if (p) { const im = h('img'); im.src = p.src; im.alt = ''; thumb.append(im); } }
  function setSelfie(on) { R.selfie = on; mPhoto.className = on ? '' : 'on'; mSelfie.className = on ? 'on' : ''; }
  function openCamera() { if (!api.canCamera()) { phToast('You no fit use camera now'); return; } R.cam = true; setSelfie(false); setThumb(); camui.hidden = false; wrap.hidden = true; document.body.classList.add('ph-cam'); api.camMode(true); api.guide && api.guide('camera'); }
  function closeCamera() { if (!R.cam) return; R.cam = false; R.selfie = false; camui.hidden = true; document.body.classList.remove('ph-cam'); api.camMode(false); if (R.open) wrap.hidden = false; }
  async function shoot() {
    if (R.shooting) return; R.shooting = true; api.beep && api.beep(1800, .05, .3);
    try { const cvs = await api.snap(); const W = 720, H = Math.round(W * cvs.height / cvs.width), c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(cvs, 0, 0, W, H);
      const src = c.toDataURL('image/jpeg', .78); S.photos.unshift({ id: 'ph' + Date.now().toString(36), t: Date.now(), src, where: api.where() }); if (S.photos.length > 24) S.photos.length = 24; save(); setThumb();
      const f = h('div', 'camflash'); document.body.append(f); setTimeout(() => f.remove(), 400); }
    catch (e) { api.toast('Camera no work this time.'); }
    R.shooting = false;
  }
  function photosApp(id) {
    if (id) { const p = S.photos.find(x => x.id === id); const b = frameApp('Photo', { back: ['Photos', () => openApp('photos')] }); if (!p) return; const v = h('div', 'px-view'), im = h('img'); im.src = p.src; im.alt = 'photo'; v.append(im, h('div', 'iph-note', `${p.where || ''} · ${ago(p.t)} ago`)); b.append(v,
      btn('iph-btn', ['Post on Gist'], () => openApp('gist', { compose: p.id })), btn('iph-btn gray', ['Set as wallpaper'], () => { S.wall = p.id; save(); setWall(); phToast('Wallpaper don change ✓'); }),
      btn('iph-btn red', ['Delete'], () => { S.photos = S.photos.filter(x => x !== p); if (S.wall === p.id) { S.wall = 0; setWall(); } save(); openApp('photos'); })); return; }
    const b = frameApp('Photos', { right: btn('iph-act', ['📷'], () => openCamera(), 'Camera') });
    if (!S.photos.length) { b.append(h('div', 'iph-note', 'No photos yet. Open Camera and snap Lagos!'), btn('iph-btn', ['Open Camera'], () => openCamera())); return; }
    const g = h('div', 'px-grid'); S.photos.forEach(p => { const im = h('img'); im.src = p.src; im.alt = 'photo'; im.loading = 'lazy'; g.append(btn('', [im], () => openApp('photos', p.id))); }); b.append(h('div', 'iph-note', `${S.photos.length} photos`), g);
  }

  // ---------------------------------------------------------------- Wallet, Weather, Settings
  // ---------------------------------------------------------------- Bank: your account (a bank, a 10-digit number), send money to other players
  // (online: the server keeps the accounts; as a guest it is only the cash you carry)
  const BK = { me: null, banks: {}, hist: [], rules: null, view: 'home', f: null, rc: null, want: false };
  const BANKS0 = { gidi: { name: 'Gidi Bank', c: '#0f8a4a', c2: '#06512b' }, zobo: { name: 'Zobo Bank', c: '#9b1f4f', c2: '#560c2a' }, agege: { name: 'Agege Trust Bank', c: '#c77d0a', c2: '#6e4204' } };
  const bankOf = k => BK.banks[k] || BANKS0[k] || { name: 'Bank', c: '#0f9b58', c2: '#0b5e3c' };
  const acctFmt = a => a ? a.slice(0, 3) + ' ' + a.slice(3, 6) + ' ' + a.slice(6) : '';
  const feeOf = (n, same) => same ? 0 : n <= 50000 ? 100 : n <= 500000 ? 250 : 500;
  const bkAlert = (x, msg) => { const b = BK.me ? bankOf(BK.me.bank) : null; sms('bank', b ? b.name : 'Bank', b ? b.c : '#0f9b58', '🏦', msg); };
  const rcRows = (rows) => { const d = h('div', 'bk-rc'); for (const [k, v] of rows) { if (v == null || v === '') continue; const r = h('div'); r.append(h('span', null, k), h('b', null, v)); d.append(r); } return d; };
  function bankMsg(m) {   // what the server says about your account
    if (m.t === 'bkout') { BK.me = null; BK.hist = []; BK.view = 'home'; BK.f = null; if (R.app === 'wallet') openApp('wallet'); refreshHome(); return; }
    if (m.t === 'bkloan') { BK.loan = m.loan || null; const n = api.naira(m.n);
      if (m.k === 'take') bkAlert(null, `Credit Alert!\nAmt: ${n}\nDesc: Bank loan\nYou owe ${api.naira(m.loan.left)} (20% interest). 15% of every job payment goes back to the bank.`);
      else if (m.k === 'collect') api.toast(`🏦 Bank collectors! Your loan is overdue: they take ${n}. ${m.loan ? `You still owe ${api.naira(m.loan.left)}.` : 'Loan settled.'}`, 5);
      else if (m.k === 'work' && !m.loan) api.toast('🏦 Your loan is fully paid. The bank thanks you!', 4);
      if (R.app === 'wallet') openApp('wallet'); refreshHome(); return; }
    if (m.t === 'bk') { BK.me = m.me; BK.banks = m.banks || BK.banks; BK.hist = m.hist || []; BK.rules = m.rules || BK.rules; BK.loan = m.loan || null;
      // money that came while you were away: the alerts now
      const seen = (S.bkSeen = S.bkSeen || {}), last = seen[m.me.acct]; const inc = BK.hist.filter(x => x.d > 0 && (last == null ? Date.now() - x.t < 864e5 : x.id > last)).slice(0, 3);
      for (const x of inc.reverse()) bkAlert(x, `Credit Alert!\nAcct: ••${m.me.acct.slice(-4)}\nAmt: ${api.naira(x.d)}\nFrom: ${x.who} (${bankOf(x.bank).name})${x.note ? `\nDesc: ${x.note}` : ''}`);
      seen[m.me.acct] = BK.hist.reduce((a, x) => Math.max(a, x.id), last || 0); save();
      if (R.app === 'wallet') openApp('wallet'); refreshHome(); return; }
    if (m.t === 'bkname') { const f = BK.f; if (!f || f.acct !== m.acct || f.bank !== m.bank) return; f.name = m.name; f.self = !!m.me; f.nmsg = m.name ? '' : m.m || 'Account not found.'; f.asking = false; if (R.app === 'wallet' && BK.view === 'send') openApp('wallet'); return; }
    if (m.t === 'bkwho') { BK.who = m; if (BK.rules && m.lim) Object.assign(BK.rules, m.lim, m.lim.up ? {} : { up: 0 }); if (R.app === 'wallet' && BK.view === 'send' && !typing()) openApp('wallet'); return; }
    if (m.t === 'bkfind') { const f = BK.f; if (!f || f.find !== m.q) return; f.looking = false; f.fmsg = m.me ? 'That is you!' : m.r ? '' : `No player called “${m.q}”. Type the full name.`; if (m.r && !m.me) pickTo(m.r); if (R.app === 'wallet' && BK.view === 'send') openApp('wallet'); return; }
    if (m.t === 'bksent') { const x = m.tx; if (BK.rules && m.lim) Object.assign(BK.rules, m.lim); if (x && !BK.hist.some(y => y.id === x.id)) BK.hist.unshift(x); BK.rc = x; BK.f = null; BK.view = 'done';
      if (x && !m.again) { bkAlert(x, `Debit Alert!\nAcct: ••${BK.me ? BK.me.acct.slice(-4) : ''}\nAmt: ${api.naira(-x.d)}${x.fee ? `\nFee: ${api.naira(x.fee)}` : ''}\nTo: ${x.who} (${bankOf(x.bank).name})${x.note ? `\nDesc: ${x.note}` : ''}\nBal: ${api.naira(api.cash())}`); S.bkSeen = S.bkSeen || {}; }
      if (R.app === 'wallet') openApp('wallet'); refreshHome(); return; }
    if (m.t === 'bktx') { const x = m.tx; if (!x || BK.hist.some(y => y.id === x.id)) return; BK.hist.unshift(x); if (BK.me) { (S.bkSeen = S.bkSeen || {})[BK.me.acct] = Math.max(S.bkSeen[BK.me.acct] || 0, x.id); save(); }
      setTimeout(() => bkAlert(x, `Credit Alert!\nAcct: ••${BK.me ? BK.me.acct.slice(-4) : ''}\nAmt: ${api.naira(x.d)}\nFrom: ${x.who} (${bankOf(x.bank).name})${x.note ? `\nDesc: ${x.note}` : ''}\nBal: ${api.naira(api.cash())}`), 300);
      if (R.app === 'wallet' && BK.view === 'home') openApp('wallet'); refreshHome(); return; }
    if (m.t === 'err') { if (BK.f) { BK.f.err = m.m; BK.f.busy = false; BK.f.asking = false; BK.f.looking = false; if (BK.view === 'confirm') BK.view = 'send'; } if (R.app === 'wallet') openApp('wallet'); else api.toast(m.m, 3); return; }
  }
  function walletApp() {
    const online = api.online && api.online();
    if (!online || !BK.me) { BK.view = 'home';
      const b = frameApp('Bank'), card = h('div', 'wx-card'); card.append(h('div', 'bk-top', 'Wallet', h('i', null, 'cash')), h('div', 'ph-big', api.naira(api.cash())), h('small', null, 'The money you carry')); b.append(card);
      if (online) { b.append(h('div', 'iph-note', 'Opening your bank account…')); if (!BK.want) { BK.want = true; api.bankSend && api.bankSend({ a: 'me' }); setTimeout(() => { BK.want = false; }, 5000); } }
      else { b.append(h('div', 'iph-note', 'Sign in online to get your own bank account: a bank, a 10-digit account number, and send money to other players.')); if (api.openOnline) b.append(btn('iph-btn', ['Go online'], () => api.openOnline())); }
      b.append(btn('iph-btn gray', ['💼 Find deliveries'], () => openApp('work'))); localTx(b); return; }
    const me = BK.me, bk = bankOf(me.bank);
    if (BK.view === 'send' || BK.view === 'confirm') return sendView(BK.view === 'confirm');
    if (BK.view === 'done' && BK.rc) { const x = BK.rc, b = frameApp('Transfer', { back: ['Bank', () => { BK.view = 'home'; BK.rc = null; openApp('wallet'); }] });
      b.append(h('div', 'bk-ok', '✅'), h('div', 'bk-big', api.naira(-x.d)), h('div', 'iph-note', 'Transfer successful'));
      b.append(rcRows([['To', x.who], ['Bank', bankOf(x.bank).name], ['Account', acctFmt(x.acct)], ['Fee', x.fee ? api.naira(x.fee) : 'Free (same bank)'], ['Narration', x.note], ['Ref', 'TRF' + String(x.id).padStart(8, '0')], ['Time', new Date(x.t).toLocaleString('en-NG', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })]]));
      b.append(btn('iph-btn', ['Done'], () => { BK.view = 'home'; BK.rc = null; openApp('wallet'); }), btn('iph-btn gray', ['Send again'], () => toSend({ acct: x.acct, bank: x.bank, name: x.who, n: '', note: '' }))); return; }
    if (BK.view === 'receive') { const b = frameApp('Receive money', { back: ['Bank', () => { BK.view = 'home'; openApp('wallet'); }] });
      b.append(h('div', 'iph-note', 'Give these to the person who wants to send you money:'), rcRows([['Account name', me.name], ['Account number', acctFmt(me.acct)], ['Bank', bk.name]]));
      b.append(btn('iph-btn', ['Copy my details'], () => copy(`${me.name}\n${me.acct}\n${bk.name}`, 'Your details don copy ✓'))); return; }
    const b = frameApp('Bank'), card = h('div', 'wx-card'); card.style.background = `linear-gradient(135deg,${bk.c},${bk.c2})`;
    const ac = h('div', 'bk-acct', acctFmt(me.acct)); ac.append(btn('', ['Copy'], () => copy(me.acct, 'Account number don copy ✓'), 'Copy account number'));
    card.append(h('div', 'bk-top', bk.name, h('i', null, 'Savings')), h('div', 'ph-big', api.naira(api.cash())), h('small', null, me.name + ' · Available balance'), ac); b.append(card);
    const row = h('div', 'bk-row'); row.append(btn('iph-btn', ['↗ Send money'], () => toSend()), btn('iph-btn gray', ['↙ Receive'], () => { BK.view = 'receive'; openApp('wallet'); })); b.append(row);
    loanRows(b);
    b.append(h('div', 'iph-h', 'EFCC bail')); b.append(h('div', 'iph-note', 'A friend in EFCC custody? Bail is ₦5,000,000, paid here to the EFCC. Type their player name.'));
    { const row = h('div', 'bk-row'), inp = h('input'); inp.placeholder = 'Player name'; inp.maxLength = 16; inp.className = 'iph-in'; inp.style.flex = '1.4'; inp.addEventListener('keydown', e => e.stopPropagation()); row.append(inp, btn('iph-btn gray', ['Pay bail'], () => { const n = inp.value.trim(); if (n.length < 3) { phToast('Type the player name.'); return; } if (confirm(`Pay ₦5,000,000 bail for ${n}?`)) api.yahooBail && api.yahooBail(n); })); b.append(row); }
    b.append(h('div', 'iph-h', 'Transfers')); if (!BK.hist.length) b.append(h('div', 'iph-note', 'No transfer yet. Send your account number to your guys!'));
    const L = h('div', 'iph-list');
    for (const x of BK.hist.slice(0, 25)) { const r = h('div', 'iph-li'), tx = h('div', 'tx'), inn = x.d > 0; tx.append(h('b', null, (inn ? 'From ' : 'To ') + x.who), h('small', null, `${bankOf(x.bank).name}${x.note ? ' · ' + x.note : ''} · ${ago(x.t)}`));
      const amt = h('span', 'rt', (inn ? '+' : '−') + api.naira(Math.abs(x.d))); amt.style.opacity = 1; amt.style.color = inn ? '#30d158' : '#ff6b5e'; r.append(h('div', 'iph-av', inn ? '⬇' : '⬆'), tx, amt); r.firstChild.style.background = inn ? '#14532d' : '#4a1d1a'; L.append(r); }
    if (L.children.length) b.append(L);
    localTx(b);
  }
  // the loan: optional, for people who want a motor now; paid back from work
  function loanRows(b) { const L = BK.loan, R = BK.rules || {}, sizes = R.loan || [100000, 250000, 500000]; b.append(h('div', 'iph-h', 'Loan'));
    if (L) { const late = Date.now() > L.due, d = Math.max(0, Math.ceil((L.due - Date.now()) / 864e5));
      b.append(h('div', 'iph-note', `You owe ${api.naira(L.left)} of ${api.naira(L.total)}. ${Math.round((R.cut || .15) * 100)}% of every job payment goes to the bank. ${late ? '⚠️ Overdue: the collectors take half of what you carry until it is settled.' : `Settle it within ${d} day${d === 1 ? '' : 's'} or the collectors come.`}`));
      const row = h('div', 'bk-row'); row.append(btn('iph-btn', ['Pay ' + api.naira(Math.min(L.left, 100000))], () => api.bankSend({ a: 'repay', n: Math.min(L.left, 100000) })), btn('iph-btn gray', ['Pay all I have'], () => api.bankSend({ a: 'repay', n: 'all' }))); b.append(row); return; }
    b.append(h('div', 'iph-note', `Need a motor now? The bank lends ${sizes.map(n => api.naira(n)).join(', ')} at ${Math.round((R.rate || .2) * 100)}% interest. You pay back from your work (${Math.round((R.cut || .15) * 100)}% of every job payment), or any time here. Miss it for 7 days and the collectors come.`));
    const row = h('div', 'bk-row'); for (const n of sizes) row.append(btn('iph-btn gray', ['Borrow ' + api.naira(n)], () => { if (confirm(`Borrow ${api.naira(n)}? You will owe ${api.naira(Math.round(n * (1 + (R.rate || .2))))}, paid from your work.`)) api.bankSend({ a: 'loan', n }); })); b.append(row); }
  function localTx(b) { b.append(h('div', 'iph-h', 'Recent')); if (!S.tx.length) b.append(h('div', 'iph-note', 'No transaction yet.')); const L = h('div', 'iph-list');
    for (const t of S.tx.slice(0, 30)) { const r = h('div', 'iph-li'), tx = h('div', 'tx'); tx.append(h('b', null, t.d > 0 ? 'Credit' : 'Debit'), h('small', null, t.w || '')); const amt = h('span', 'rt', (t.d > 0 ? '+' : '−') + api.naira(Math.abs(t.d))); amt.style.opacity = 1; amt.style.color = t.d > 0 ? '#30d158' : '#ff6b5e'; r.append(h('div', 'iph-av', t.d > 0 ? '⬇' : '⬆'), tx, amt); r.firstChild.style.background = t.d > 0 ? '#14532d' : '#4a1d1a'; L.append(r); }
    if (L.children.length) b.append(L); }
  function copy(text, msg) { try { navigator.clipboard.writeText(text).then(() => phToast(msg), () => phToast(text)); } catch (e) { phToast(text); } }
  const typing = () => { const a = document.activeElement; return !!(a && a.tagName === 'INPUT' && a.value && R.view && R.view.contains(a)); };
  const short = n => { const [d, u] = n >= 1e12 ? [1e12, 'T'] : n >= 1e9 ? [1e9, 'B'] : n >= 1e6 ? [1e6, 'M'] : n >= 1e3 ? [1e3, 'K'] : [1, '']; return '₦' + (Math.floor(n / d * 10) / 10) + u; };
  function pickTo(p) { Object.assign(BK.f, { acct: p.acct, bank: p.bank, name: p.n, self: false, asking: false, nmsg: '', fmsg: '', err: '', byNo: false }); }
  function toSend(f) { BK.f = f || { acct: '', bank: '', name: null, n: '', note: '' }; BK.view = 'send'; api.bankSend && api.bankSend({ a: 'who' }); openApp('wallet'); }
  // who gets it: the players near you, your friends, the ones you paid before, a name, or the old way with the account number
  function pickView(b, f) {
    const W = BK.who || { near: [], fr: [] }, seen = new Set();
    const list = (t, L, sub) => { L = L.filter(p => !seen.has(p.acct)); if (!L.length) return; b.append(h('div', 'iph-h', t)); const d = h('div', 'iph-list'); for (const p of L) { seen.add(p.acct); const x = btn('iph-li bk-p', [h('div', 'iph-av', p.n[0].toUpperCase()), h('div', 'tx', h('b', null, p.n), h('small', null, sub(p))), h('span', 'rt', 'Send ›')], () => { pickTo(p); openApp('wallet'); }, 'Send money to ' + p.n); x.firstChild.style.background = bankOf(p.bank).c; d.append(x); } b.append(d); };
    b.append(h('div', 'iph-h', 'Player name')); const row = h('div', 'bk-find'), i = h('input', 'iph-in'); i.placeholder = 'Type their full name'; i.maxLength = 24; i.value = f.find || ''; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('aria-label', 'Player name');
    const go = () => { const v = i.value.trim(); if (v.length < 2 || f.looking) return; f.find = v; f.fmsg = ''; f.looking = true; i.blur(); if (!api.bankSend({ a: 'who', n: v })) { f.looking = false; f.fmsg = 'No network. Check that you are online.'; } setTimeout(() => { if (BK.f === f && f.looking) { f.looking = false; f.fmsg = 'No answer. Try again.'; if (R.app === 'wallet') openApp('wallet'); } }, 8000); openApp('wallet'); };
    i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') go(); }); i.addEventListener('input', () => { f.find = i.value; }); row.append(i, btn('iph-btn', [f.looking ? '…' : 'Find'], go)); b.append(row);
    if (f.fmsg) b.append(h('div', 'bk-err', f.fmsg));
    list('Near you', W.near, () => 'Close to you now'); const ben = []; for (const x of BK.hist) if (x.d < 0 && x.acct && !ben.some(y => y.acct === x.acct)) ben.push({ n: x.who, acct: x.acct, bank: x.bank });
    list('Your friends', W.fr, p => p.on ? 'Online now' : 'Offline. They get it when they come back'); list('Sent before', ben.slice(0, 6), p => bankOf(p.bank).name);
    if (!seen.size) b.append(h('div', 'iph-note', 'Nobody near you now. Stand close to a player, or type their name.'));
    b.append(btn('iph-btn gray', ['Use an account number'], () => { f.byNo = true; openApp('wallet'); }));
  }
  function sendView(confirm) {
    const f = BK.f || (BK.f = { acct: '', bank: '', name: null, n: '', note: '' }), me = BK.me;
    const n = parseInt(String(f.n).replace(/\D/g, ''), 10) || 0, fee = f.bank ? feeOf(n, f.bank === me.bank) : 0;
    if (confirm) { const b = frameApp('Confirm', { back: ['Edit', () => { BK.view = 'send'; openApp('wallet'); }] });
      b.append(h('div', 'bk-big', api.naira(n)), rcRows([['To', f.name], ['Bank', bankOf(f.bank).name], ['Account', acctFmt(f.acct)], ['Fee', fee ? api.naira(fee) : 'Free (same bank)'], ['Total', api.naira(n + fee)], ['Narration', f.note]]));
      if (f.err) b.append(h('div', 'bk-err', f.err));
      b.append(btn('iph-btn', [f.busy ? 'Sending…' : 'Send ' + api.naira(n)], () => { if (f.busy) return; f.busy = true; f.err = ''; f.q = f.q || ('t' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
        if (!api.bankSend({ a: 'send', acct: f.acct, bank: f.bank, n, note: f.note, q: f.q })) { f.busy = false; f.err = 'No network. Check that you are online.'; } openApp('wallet');
        setTimeout(() => { if (BK.f === f && f.busy) { f.busy = false; f.err = 'No answer from the bank. Check your history before you send again.'; if (R.app === 'wallet') openApp('wallet'); } }, 9000); }),
        btn('iph-btn gray', ['Cancel'], () => { BK.view = 'home'; BK.f = null; openApp('wallet'); })); return; }
    const b = frameApp('Send money', { back: ['Bank', () => { BK.view = 'home'; BK.f = null; openApp('wallet'); }] });
    const Lm = BK.rules || {}; if (Lm.most) { const d = h('div', 'bk-lim'); d.append(h('b', null, `${Lm.title}: up to ${short(Lm.most)} at a time`), h('small', null, `${short(Lm.left)} left to send today${Lm.up ? ` · ${Lm.upTitle}: up to ${short(Lm.up)}` : ''}`)); b.append(d); }
    if (!f.name && !f.byNo) return pickView(b, f);
    if (f.name && !f.byNo) { const d = h('div', 'iph-list'), x = h('div', 'iph-li'); x.append(h('div', 'iph-av', f.name[0].toUpperCase()), h('div', 'tx', h('b', null, f.name), h('small', null, `${bankOf(f.bank).name} · ${acctFmt(f.acct)}`)), btn('bk-chg', ['Change'], () => { Object.assign(f, { name: null, acct: '', bank: '', err: '' }); openApp('wallet'); })); x.firstChild.style.background = bankOf(f.bank).c; d.append(x); b.append(h('div', 'iph-h', 'Send to'), d, h('div', 'iph-h', 'Amount')); }
    else b.append(btn('bk-chg', ['‹ Pick a player instead'], () => { Object.assign(f, { byNo: false, name: null, acct: '', bank: '', err: '' }); openApp('wallet'); }));
    if (f.byNo) {
    b.append(h('div', 'iph-h', 'Account number'));
    const ai = h('input', 'iph-in'); ai.inputMode = 'numeric'; ai.maxLength = 10; ai.placeholder = '10 digits'; ai.value = f.acct; ai.autocomplete = 'off';
    const nm = h('div', 'bk-name' + (f.name ? ' ok' : f.nmsg ? ' bad' : ''), f.asking ? 'Checking…' : f.name ? '✓ ' + f.name + (f.self ? ' (you)' : '') : f.nmsg || '');
    const ask = () => { f.name = null; f.nmsg = ''; if (f.acct.length === 10 && f.bank) { f.asking = true; nm.className = 'bk-name'; nm.textContent = 'Checking…'; api.bankSend({ a: 'name', acct: f.acct, bank: f.bank }); } else { nm.textContent = ''; } };
    ai.addEventListener('keydown', e => e.stopPropagation()); ai.addEventListener('input', () => { const v = ai.value.replace(/\D/g, '').slice(0, 10); if (v !== ai.value) ai.value = v; if (v !== f.acct) { f.acct = v; f.err = ''; ask(); } });
    b.append(ai, h('div', 'iph-h', 'Bank'));
    const bs = h('div', 'bk-banks'); for (const k of Object.keys(BK.banks).length ? Object.keys(BK.banks) : Object.keys(BANKS0)) { const B = bankOf(k), x = btn(f.bank === k ? 'on' : '', [B.name], () => { if (f.bank === k) return; f.bank = k; f.err = ''; ask(); openApp('wallet'); }); if (f.bank === k) x.style.background = B.c; bs.append(x); }
    b.append(bs, nm, h('div', 'iph-h', 'Amount')); }
    const mi = h('input', 'iph-in'); mi.inputMode = 'numeric'; mi.placeholder = '₦ how much'; mi.value = n ? n.toLocaleString('en-NG') : ''; mi.addEventListener('keydown', e => e.stopPropagation());
    const feeL = h('div', 'bk-fee', f.bank ? (fee ? `Fee ${api.naira(fee)} (another bank)` : 'No fee (same bank)') : 'Same bank: no fee. Another bank: ₦100 to ₦500.');
    mi.addEventListener('input', () => { const v = parseInt(mi.value.replace(/\D/g, ''), 10) || 0; f.n = v ? String(v) : ''; f.err = ''; const fe = f.bank ? feeOf(v, f.bank === me.bank) : 0; feeL.textContent = f.bank ? (fe ? `Fee ${api.naira(fe)} (another bank)` : 'No fee (same bank)') : feeL.textContent; });
    mi.addEventListener('change', () => { const v = parseInt(mi.value.replace(/\D/g, ''), 10) || 0; mi.value = v ? v.toLocaleString('en-NG') : ''; });
    const M0 = Lm.most || 1e6, qk = h('div', 'iph-chips'); [M0 / 100, M0 / 20, M0 / 10, M0 / 2, M0].forEach(v => qk.append(btn('', [short(v)], () => { f.n = String(v); f.err = ''; openApp('wallet'); })));
    b.append(mi, qk, feeL, h('div', 'iph-h', 'Narration (optional)'));
    const ni = h('input', 'iph-in'); ni.maxLength = 40; ni.placeholder = 'e.g. for food'; ni.value = f.note || ''; ni.addEventListener('keydown', e => e.stopPropagation()); ni.addEventListener('input', () => { f.note = ni.value; });
    b.append(ni);
    if (f.err) b.append(h('div', 'bk-err', f.err));
    b.append(btn('iph-btn', ['Continue'], () => { const v = parseInt(String(f.n).replace(/\D/g, ''), 10) || 0, Rl = BK.rules || { least: 100, most: 1e6, left: 1e6 };
      const e = f.acct.length !== 10 ? 'Put the 10-digit account number.' : !f.bank ? 'Pick their bank.' : f.asking ? 'Wait, checking the account…' : !f.name ? (f.nmsg || 'Account not found.') : f.self ? 'That one is your own account.' : v < Rl.least || v > Rl.most ? `Send between ${api.naira(Rl.least)} and ${api.naira(Rl.most)} at a time.` : v > Rl.left ? `You can send ${api.naira(Rl.left)} more today.` : v + feeOf(v, f.bank === me.bank) > api.cash() ? 'Insufficient funds.' : '';
      if (e) { f.err = e; openApp('wallet'); return; } f.n = String(v); f.q = null; BK.view = 'confirm'; openApp('wallet'); }));
  }
  function weatherApp() { const b = frameApp('Weather'); R.view.style.background = 'linear-gradient(180deg,#3a7bd5,#1c3f7a)'; const w = h('div', 'wt'); w.append(h('div', 'c', 'Mushin, Lagos'), h('div', 't', temp() + '°'), h('div', 'c', `${wxIcon()} ${api.weather()}`), h('small', null, `${api.clock()} · Feels like ${temp() + 3}°`));
    const hrs = h('div', 'wt-hours'), h0 = api.hour(); for (let i = 0; i < 6; i++) { const hr = (Math.floor(h0) + i * 2) % 24, d = h('div'); const tt = Math.round(27 + 5 * Math.cos((hr - 14) / 24 * 6.283) - api.rain() * 4 * (i < 2 ? 1 : .5)); d.append(h('span', null, i ? `${hr}:00` : 'Now'), h('i', null, (hr < 7 || hr > 18) ? '🌙' : i < 2 ? wxIcon() : '⛅'), h('span', null, tt + '°')); hrs.append(d); }
    w.append(hrs, h('div', 'iph-note', api.rain() > .2 ? 'Rain dey fall. Carry umbrella and drive slow.' : 'Normal Lagos weather. Drink water, the sun no dey play.')); b.append(w); }
  function settingsApp() { const b = frameApp('Settings', { light: true }), sec = t => { b.append(h('div', 'iph-h', t)); const L = h('div', 'iph-list'); b.append(L); return L; };
    const row = (L, e, col, t, x, fn, sw) => { const i = h('i', null, e), q = btn('st-row', [i, h('span', null, t, x ? h('small', null, x) : null), sw === undefined ? h('u', null, '›') : h('span', 'st-sw' + (sw ? ' on' : ''))], () => { api.click && api.click(); fn(); }, t); i.style.background = col; if (sw !== undefined) { q.lastChild.style.flex = 'none'; q.setAttribute('role', 'switch'); q.setAttribute('aria-checked', String(!!sw)); } L.append(q); };
    const H = sec('Help'); row(H, '👉', '#1f9d57', 'What should I do now?', 'Shows your work and where to go', () => { if (api.goal && api.goal()) api.goalGo(); else openApp('hustle'); });
    row(H, '?', '#5b5bd6', 'What is each app for?', '', () => openApp('allapps')); if (api.tips) { const on = api.tips(); row(H, '💡', '#e8a400', 'Tips and the pointing hand', on ? 'On' : 'Off', () => { api.tips(!on); openApp('settings'); }, on); row(H, '↻', '#0a84ff', 'Teach me again from the start', '', () => { api.tips('again'); phToast('Close your phone to start'); }); }
    if (api.online && api.online()) row(sec('Players'), '💬', '#1f9d57', 'Who can message me?', 'Everybody near, friends only, or quiet', () => api.chat('set'));
    row(sec('The game'), '⚙️', '#6b7280', 'Graphics, sound and buttons', 'Opens the game settings', () => api.gameSettings && api.gameSettings());
    b.append(h('div', 'iph-h', 'Your name on Gist')); const inp = h('input', 'iph-in'); inp.value = S.name || api.playerName() || ''; inp.maxLength = 20; inp.style.background = '#fff'; inp.addEventListener('keydown', e => e.stopPropagation()); inp.addEventListener('change', () => { S.name = inp.value.trim(); save(); phToast('Name saved'); }); b.append(inp);
    b.append(h('div', 'iph-h', 'Wallpaper')); const g = h('div', 'px-grid'); g.style.margin = '0';
    WALLS.forEach((w, i) => { const d = h('div'); d.style.cssText = `width:100%;height:100%;background:${w.css};background-size:cover;outline:${S.wall === i ? '3px solid #0a84ff' : 'none'};outline-offset:-3px`; g.append(btn('', [d], () => { S.wall = i; save(); setWall(); openApp('settings'); }, w.n)); });
    b.append(g, h('div', 'iph-note', 'Want your own picture? Open it in Photos and set it as wallpaper.')); }

  // ---------------------------------------------------------------- notifications
  // nothing pops up, inside the phone or outside it: new things only raise the red number on the apps and on the phone button
  function notify(app, title, text, quiet) {
    if (app === 'gist') { if (quiet || (R.open && R.app === 'gist')) return; R.badge.gist++; }
    setBadges();
  }

  // ---------------------------------------------------------------- what the game tells the phone
  let cashQ = 0, cashT = null, cashW = '';
  // news never rebuilds the page under your finger: it waits until you let go (a tap needs the same button down and up)
  let down = false; const held = [];
  { const up = () => { if (down) setTimeout(() => { down = false; while (held.length && !down) event(...held.shift()); }, 40); }; wrap.addEventListener('pointerdown', () => { down = true; }, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true); }
  function event(kind, d = {}) {
    if (down && held.length < 60) { held.push([kind, d]); return; }
    if (kind === 'dm') { if ((R.dm || 0) !== d.n) { R.dm = d.n; setBadges(); } if (R.open && R.app === 'msg' && !R.thread) { const k = dmKey(); if (k !== R.dmK) openApp('msg'); } return; }
    if (kind === 'rich') { if (R.app === 'rich') richList(); return; }
    if (kind === 'cash') { const t = { d: d.d, t: Date.now(), w: d.why || api.where() }; S.tx.unshift(t); if (S.tx.length > 40) S.tx.length = 40; save(); cashQ += d.d; cashW = t.w; clearTimeout(cashT);
      cashT = setTimeout(() => { if (Math.abs(cashQ) >= 100) bkAlert(null, `${cashQ > 0 ? 'Credit' : 'Debit'} Alert! Acct: ••${BK.me ? BK.me.acct.slice(-4) : '4521'}\nAmt: ${api.naira(Math.abs(cashQ))}\nDesc: ${cashW}\nBal: ${api.naira(api.cash())}`); cashQ = 0; }, 2500); if (R.app === 'wallet' && (BK.view === 'home' || !BK.me)) openApp('wallet'); refreshHome(); return; }
    if (kind === 'bank') { bankMsg(d); return; }
    if (kind === 'family') { if (R.open && R.app === 'rent') openApp('rent'); return; }
    if (kind === 'partyup') { if (R.open && R.app === 'gist' && R.gistTab === 'party' && !(document.activeElement && document.activeElement.classList.contains('iph-in'))) openApp('gist'); return; }
    if (kind === 'party') { R.badge.gist = (R.badge.gist || 0) + 1; setBadges(); return; }
    if (kind === 'loveup') { if (R.open && R.app === 'love') openApp('love'); return; }
    if (kind === 'polup') { if (R.open && R.app === 'politics') openApp('politics'); return; }
    if (kind === 'photo') { S.photos.unshift({ id: 'ph' + Date.now().toString(36), t: Date.now(), src: d.src, where: 'Flex Card' }); if (S.photos.length > 24) S.photos.length = 24; save(); return; }   // the Love app changed from outside (a player answered)
    if (kind === 'hustle') { if (R.open && R.app === 'hustle') openApp('hustle'); return; }
    if (kind === 'school' || kind === 'prin') { if (kind === 'prin') R.badge.prin = d | 0; const on = shown('prin') ? 1 : 0; if (on !== (R.prOn || 0)) { R.prOn = on; badges.prin = []; buildHome(); } setBadges(); if (R.open && R.app === 'school') openApp('school', R.scK); if (R.open && R.app === 'prin') openApp('prin'); return; }
    if (kind === 'mega') { if (R.open && R.app === 'mega') openApp('mega', R.mgK); return; }
    if (kind === 'civiljob' || kind === 'hoteljob' || kind === 'bouncerjob' || kind === 'storejob' || kind === 'footballjob' || kind === 'nannyjob') { if (kind === 'footballjob' && document.activeElement && document.activeElement.tagName === 'INPUT' && scr.contains(document.activeElement)) return;   // (you are writing the name for your shirt)
      if (R.open && R.app === kind) openApp(kind, R.pj && R.pj[kind] && R.pj[kind].p); return; }
    if (kind === 'teachjob') { if (R.open && R.app === 'teachjob') openApp('teachjob', R.tjP); return; }
    if (kind === 'guardjob' || kind === 'officejob' || kind === 'hospitaljob') { if (R.open && R.app === kind) openApp(kind, R.pj && R.pj[kind] && R.pj[kind].p); return; }
    if (kind === 'bankjob') { if (R.open && R.app === 'bankjob') openApp('bankjob', R.bjP); return; }
    if (kind === 'ranks') { if (R.open && R.app === 'ranks') openApp('ranks', R.rkP); return; }
    if (kind === 'orders' || kind === 'daily') { R.badge.daily = kind === 'daily' ? d : R.badge.daily; setBadges(); if (R.open && R.app === kind) openApp(kind); return; }
    if (kind === 'services') { if (R.open && R.app === 'services') servicesApp(0); return; }
    if (kind === 'cbn') { if (R.open && R.app === 'cbn') { const a = document.activeElement, k = R.view && R.view.contains(a) && a.classList.contains('cb-ta') ? a.dataset.k : null, s = k !== null ? [a.selectionStart, a.selectionEnd] : 0; openApp('cbn'); const n = s && R.view.querySelector(`.cb-ta[data-k="${k}"]`); if (n) { n.focus({ preventScroll: true }); n.setSelectionRange(...s); } } return; }
    if (kind === 'sms') { sms(d.id, d.n, d.c, d.e, d.x); if (d.nb && !R.open && api.news) api.news({ n: d.n, e: d.e, x: d.x }); return; }
    if (kind === 'ride') { sms('oyaride', 'Naija Ride', '#f2b705', '🚕', `Your ${d.bike ? 'okada' : 'car'} to ${d.name} don book. Driver: ${d.who}. Fare: ${api.naira(d.fare)}, pay cash. Safe journey!`); return; }
    gistEvent(kind, d);
  }

  // ---------------------------------------------------------------- open, close, every frame
  function open() { R.open = true; wrap.hidden = false; setWall(); const rk = !!(api.rent && api.rent()); if (!home.firstChild || R.rentIc !== rk) { R.rentIc = rk; buildHome(); } refreshHome(); setBadges(); if (R.app === 'ride' || R.app === 'work') openApp(R.app); else if (!R.app) { home.classList.remove('away'); } syncNav(); }
  function close() { R.open = false; endCall(true); closeCamera(); wrap.hidden = true; }
  let tk = 0;
  function tick(dt) { tk += dt; if (tk < 1) return; tk = 0; if (!api.started()) return; tickGist(); if (R.open) { timeEl.textContent = api.clock(); if (!R.app) refreshHome(); } }
  // the selfie camera: in front of you, at arm's length, looking back at your face
  // the phone camera: what you see from your own eyes, or (selfie) from arm's length in front, looking back at your face
  function camHook(cam) { if (!R.cam) return false; const p = api.pose();
    if (R.selfie) { const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
      cam.position.set(p.x + fx * 1.05 - rx * .18, p.y + 1.62, p.z + fz * 1.05 - rz * .18); cam.lookAt(p.x, p.y + 1.55, p.z); return true; }
    const pp = p.cp - .22, sx = Math.sin(p.cy), cz = Math.cos(p.cy), ex = p.x + sx * .45, ez = p.z + cz * .45, ey = p.y + 1.62;
    cam.position.set(ex, ey, ez); cam.lookAt(ex + sx * Math.cos(pp), ey - Math.sin(pp), ez + cz * Math.cos(pp)); return true; }
  const cam = () => R.cam;
  function test(what) { if (what === 'dispatch') return JSON.stringify(api.callPolice(api.nearPlaces(1)[0], 'Fight')); if (what === 'camera') { if (!R.open) api.reopen(); openCamera(); return 1; } if (what === 'shoot') { shoot(); return 1; } if (what === 'selfie') { setSelfie(true); return 1; } if (what === 'closecam') { closeCamera(); return 1; } if (what === 'home') { toHome(); return 1; } if (what === 'back') { goBack(); return 1; } if (what === 'badge') return pbN.hidden ? 0 : pbN.textContent; if (what.startsWith && what.startsWith('sms:')) { sms('mama', 'Mama', '#e91e63', '👩🏾', what.slice(4)); return 1; } if (what === 'gistev') { R.badge.gist++; setBadges(); return 1; } if (what === 'police') { openApp('phone'); startCall(CONTACTS.find(c => c.police)); return 1; } if (what && what.startsWith('call:')) { openApp('phone'); startCall(CONTACTS.find(c => c.id === what.slice(5))); return 1; } if (what && what.startsWith('tap:')) { const b = [...scr.querySelectorAll('button')].find(x => x.textContent.includes(what.slice(4))); if (b) { b.click(); return 1; } return 0; } openApp(what); return 1; }
  setBadges();
  function openTo(k, a) { open(); openApp(k, a); }
  return { open, openTo, close, event, tick, camHook, cam, closeCamera, test, back: goBack, home: toHome, isOpen: () => R.open, app: () => R.app, bank: () => ({ me: BK.me, view: BK.view, f: BK.f, hist: BK.hist.length, rc: BK.rc }) };
}
