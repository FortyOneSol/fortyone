// 41 compound audio: 100% WebAudio-synthesized (no audio files, no samples, no third-party audio). Starts on first user gesture.
const KEY="f41lobby.snd";
export function initAudio({frameFns,pl,getPts}){
  let an=null,ac=null,master,mus,sfx,rev,revG,musBus,lounge,office,ready=false,loopT=null,nextT=0,step=0,spinN=null;
  let cfg={m:1,s:1};try{Object.assign(cfg,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(e){}};
  const AC=window.AudioContext||window.webkitAudioContext;
  let lastBig=0,zone="floor",nz=null;
  // ---- helpers
  const now=()=>ac.currentTime;
  function noiseBuf(sec){const b=ac.createBuffer(1,Math.ceil(ac.sampleRate*sec),ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b}
  let nb=null;
  function env(g,t,a,d,pk,end=0.0001){g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(pk,t+a);g.gain.exponentialRampToValueAtTime(end,t+a+d)}
  function tone(f,t,{type="sine",d=.2,a=.004,v=.3,f2=0,out=sfx,det=0,lp=0}={}){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);f2&&o.frequency.exponentialRampToValueAtTime(f2,t+d);det&&(o.detune.value=det);env(g,t,a,d,v);let n=o;if(lp){const l=ac.createBiquadFilter();l.type="lowpass";l.frequency.value=lp;o.connect(l);n=l}n.connect(g);g.connect(out);o.start(t);o.stop(t+a+d+.05)}
  function noise(t,{d=.1,f=3000,f2=0,q=1,type="bandpass",v=.3,a=.002,out=sfx}={}){const s=ac.createBufferSource();s.buffer=nb;s.loopStart=Math.random();s.loop=!0;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);f2&&fl.frequency.exponentialRampToValueAtTime(f2,t+d);fl.Q.value=q;const g=ac.createGain();env(g,t,a,d,v);s.connect(fl);fl.connect(g);g.connect(out);s.start(t,Math.random()*.5);s.stop(t+a+d+.05)}
  const ping=(t,f=2600,v=.12)=>{tone(f,t,{type:"sine",d:.28,v});tone(f*2.4,t,{type:"sine",d:.14,v:v*.5})};
  // ---- sfx library
  const S={
    deal(t){noise(t,{d:.11,f:4200,f2:1400,q:.8,v:.5});noise(t+.09,{d:.03,f:1800,q:2,v:.25})},
    flip(t){noise(t,{d:.07,f:2600,f2:5200,q:1.1,v:.4});noise(t+.075,{d:.05,f:1500,q:2,v:.3});tone(220,t+.07,{d:.05,v:.12,type:"triangle"})},
    chip(t){for(let i=0;i<3;i++){const u=t+i*.055+Math.random()*.012;tone(2300+Math.random()*500,u,{type:"triangle",d:.05,v:.16});noise(u,{d:.025,f:5200,q:3,v:.18})}},
    chips(t){for(let i=0;i<7;i++){const u=t+i*.06+Math.random()*.03;tone(1900+Math.random()*900,u,{type:"triangle",d:.06,v:.16});noise(u,{d:.03,f:4800,q:3,v:.15})}},
    ui(t){tone(780,t,{type:"triangle",d:.05,v:.1});tone(1180,t+.02,{type:"triangle",d:.05,v:.06})},
    lever(t){tone(130,t,{d:.18,f2:45,v:.7});noise(t,{d:.12,f:700,q:2,v:.35});tone(190,t+.01,{type:"square",d:.05,v:.1,lp:900});noise(t+.28,{d:.08,f:1100,q:2,v:.22})},
    thunk(t){tone(150,t,{d:.14,f2:55,v:.6});noise(t,{d:.05,f:1400,q:1.5,v:.3})},
    lose(t){tone(392,t,{type:"triangle",d:.28,v:.16,lp:1800});tone(311,t+.17,{type:"triangle",d:.4,v:.16,lp:1800})},
    win(t){[523,659,784,1047].forEach((f,i)=>{tone(f,t+i*.09,{type:"triangle",d:.3,v:.2,lp:3200});tone(f*2,t+i*.09,{type:"sine",d:.18,v:.05})});for(let i=0;i<8;i++)ping(t+.38+i*.07+Math.random()*.03,2200+Math.random()*1800,.1)},
    small(t){[659,880].forEach((f,i)=>tone(f,t+i*.08,{type:"triangle",d:.22,v:.18,lp:3000}));for(let i=0;i<3;i++)ping(t+.2+i*.08,2600+Math.random()*1200,.09)},
    jackpot(t){const ch=[523,659,784,1047,1319,1568,2093];ch.forEach((f,i)=>{tone(f,t+i*.08,{type:"triangle",d:.5,v:.22,lp:4000});tone(f/2,t+i*.08,{type:"sine",d:.6,v:.18})});
      [[523,659,784],[587,740,880],[659,784,1047]].forEach((c,k)=>c.forEach(f=>tone(f,t+.75+k*.34,{type:"sawtooth",d:.6,v:.07,lp:2200})));
      tone(500,t+.1,{type:"sine",d:1.6,f2:1500,v:.05});
      for(let i=0;i<34;i++)ping(t+.3+i*.075+Math.random()*.05,1800+Math.random()*2600,.1);
      noise(t+.7,{d:1.6,f:6000,q:.7,type:"highpass",v:.08})},
    coin(t){ping(t,2900,.11);ping(t+.07,3600,.08)},
    toss(t){tone(900,t,{d:.5,f2:2000,v:.08});for(let i=0;i<4;i++)ping(t+.5+i*.08,3200-i*350,.1)},
    blip(t){tone(520,t,{type:"square",d:.09,f2:900,v:.08,lp:2400})},
    bad(t){tone(260,t,{type:"square",d:.2,f2:120,v:.09,lp:1200})},
    door(t){noise(t,{d:.6,f:300,f2:900,q:.7,v:.18});tone(90,t,{d:.5,f2:60,v:.25})}
  };
  function play(n,delay=0){if(!ac||!ready||!cfg.s)return;const f=S[n];if(!f)return;if(ac.state!=="running")ac.resume();if(n==="win"||n==="small"||n==="jackpot"||n==="chips")lastBig=performance.now();try{f(now()+.01+delay)}catch(e){}}
  // reel spin loop
  function spinStart(){if(!ac||!cfg.s||spinN)return;const t=now();const o=ac.createOscillator(),g=ac.createGain(),l=ac.createBiquadFilter(),lf=ac.createOscillator(),lg=ac.createGain();o.type="sawtooth";o.frequency.value=82;l.type="lowpass";l.frequency.value=420;lf.frequency.value=19;lg.gain.value=.22;g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(.2,t+.15);lf.connect(lg);lg.connect(g.gain);o.connect(l);l.connect(g);g.connect(sfx);o.start(t);lf.start(t);
    const iv=setInterval(()=>{if(ac&&ac.state==="running")noise(now(),{d:.025,f:3200+Math.random()*1500,q:3,v:.14})},52);spinN={o,g,lf,iv}}
  function spinStop(){if(!spinN)return;const s=spinN;spinN=null;clearInterval(s.iv);const t=now();s.g.gain.cancelScheduledValues(t);s.g.gain.setTargetAtTime(0.0001,t,.06);try{s.o.stop(t+.4);s.lf.stop(t+.4)}catch(e){}}
  // ---- music: generative lounge (Fmaj9 / Dm9 / Gm9 / C13), brushes, upright-ish bass, Rhodes-like keys, sparse melody
  const BPM=74,SP=60/BPM/2; // eighth note
  const mid=n=>440*Math.pow(2,(n-69)/12);
  const CH=[[53,57,60,64,67],[50,57,60,64,65],[55,58,62,65,69],[48,58,62,64,69]],BASS=[41,38,43,36],PENT=[72,74,76,79,81,84,67,69];
  function rhodes(f,t,v,d){tone(f,t,{type:"sine",d,v:v,a:.006,out:musBus});tone(f*2,t,{type:"sine",d:d*.25,v:v*.35,a:.002,out:musBus});tone(f*4.01,t,{type:"sine",d:.08,v:v*.12,a:.001,out:musBus})}
  function sched(){if(!ac)return;while(nextT<now()+.6){const t=nextT,bar=Math.floor(step/8)%4,b=step%8;
      if(zone==="floor"){
        if(b===0){CH[bar].forEach((n,i)=>rhodes(mid(n),t+i*.012,.045,2.4));tone(mid(BASS[bar]),t,{d:1.1,v:.2,out:musBus,a:.01})}
        if(b===3||b===6){tone(mid(BASS[bar]+(b===6?7:0)),t,{d:.5,v:.12,out:musBus,a:.01})}
        if(b===5&&Math.random()<.7)CH[bar].slice(1,4).forEach((n,i)=>rhodes(mid(n),t+i*.01,.03,.9));
        if(b%2===1)noise(t,{d:.07,f:6500,q:.6,type:"highpass",v:.05,out:musBus});
        if(b===2||b===6)noise(t,{d:.12,f:2200,q:.9,v:.04,out:musBus});
        if(Math.random()<.34&&b!==0){rhodes(mid(PENT[Math.floor(Math.random()*PENT.length)]),t,.05,1.3)}
      }else{ // trading room: slower, thinner pad
        if(b===0&&bar%2===0){[57,60,64].forEach((n,i)=>tone(mid(n),t+i*.02,{type:"sine",d:4.6,a:1.2,v:.04,out:musBus}))}
        if(b===4&&Math.random()<.5)tone(mid(PENT[Math.floor(Math.random()*5)]-12),t,{d:1.6,a:.01,v:.04,out:musBus})}
      nextT+=SP*(b%2?1.12:.9);step++}}
  function ambience(){ // office hum for trading room
    const t=now();const s=ac.createBufferSource();s.buffer=noiseBuf(3);s.loop=!0;const f=ac.createBiquadFilter();f.type="lowpass";f.frequency.value=260;const g=ac.createGain();g.gain.value=.5;s.connect(f);f.connect(g);g.connect(office);s.start(t);
    const o=ac.createOscillator();o.frequency.value=120;const og=ac.createGain();og.gain.value=.05;o.connect(og);og.connect(office);o.start(t)}
  function build(){ac=new AC({latencyHint:"interactive"});master=ac.createGain();master.gain.value=.9;const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;master.connect(comp);comp.connect(ac.destination);an=ac.createAnalyser();an.fftSize=1024;comp.connect(an);
    sfx=ac.createGain();sfx.gain.value=cfg.s?.7:0;sfx.connect(master);mus=ac.createGain();mus.gain.value=cfg.m?.27:0;mus.connect(master);
    musBus=ac.createGain();musBus.connect(mus);
    // small generated reverb
    const len=Math.floor(ac.sampleRate*1.8),ir=ac.createBuffer(2,len,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3)}
    rev=ac.createConvolver();rev.buffer=ir;revG=ac.createGain();revG.gain.value=.5;musBus.connect(rev);rev.connect(revG);revG.connect(mus);
    office=ac.createGain();office.gain.value=0;office.connect(mus);nb=noiseBuf(1.5);ambience();
    ready=true;nextT=now()+.15;loopT=setInterval(sched,150);sched()}
  function unlock(){if(!AC)return;if(!ac)build();if(ac.state!=="running")ac.resume();try{const b=ac.createBuffer(1,1,22050),s=ac.createBufferSource();s.buffer=b;s.connect(ac.destination);s.start(0)}catch(e){}}
  ["pointerdown","touchstart","touchend","mousedown","click","keydown"].forEach(ev=>addEventListener(ev,function h(){unlock();if(ac&&ac.state==="running"){["pointerdown","touchstart","touchend","mousedown","click","keydown"].forEach(e=>removeEventListener(e,h,!0))}},{capture:!0,passive:!0}));
  document.addEventListener("visibilitychange",()=>{if(!ac)return;document.hidden?ac.suspend():(cfg.m||cfg.s)&&ac.resume()});
  function apply(){if(!ac)return;const t=now();mus.gain.setTargetAtTime(cfg.m?.27:0,t,.2);sfx.gain.setTargetAtTime(cfg.s?.7:0,t,.05);if(!cfg.s)spinStop()}
  // zone: trading room swaps to hum + thin pad
  let lp=0,pts0=null;
  frameFns.push((dt)=>{lp+=dt;if(lp<.3)return;lp=0;const z=pl.x>15.5&&pl.z<-7&&pl.z>-27?"trade":"floor";if(z!==zone){zone=z;if(ac&&ready){office.gain.setTargetAtTime(z==="trade"?.55:0,now(),.8)}}
    const p=getPts();if(pts0===null)pts0=p;if(p>pts0&&ready&&performance.now()-lastBig>1800&&!window.__lobby_noCoin)play("coin");pts0=p});
  // generic UI clicks inside game panels
  addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("button");if(!b)return;const id=b.id||"";if(b.closest(".ghud")){if(id==="aC4"||id==="aC1")play("toss");else if(id==="bjDeal"||id==="bjHit"||id==="bjStand"||id==="slSpin")play("chip");else if(id==="gLeave")play("door");else if(b.closest(".agrid,.amem"))play("blip");else play("ui")}else if(b.closest(".hudbtns,.tvtabs,#start"))play("ui")},!0);
  // HUD speaker toggles
  const hb=document.querySelector(".hudbtns");
  if(hb){const w=document.createElement("div");w.className="snd";w.innerHTML='<button id="sndM" aria-label="music on/off" title="music"><span>♪</span></button><button id="sndS" aria-label="sound effects on/off" title="sound effects"><span>🔊</span></button>';hb.appendChild(w);
    const bm=w.querySelector("#sndM"),bs=w.querySelector("#sndS");const rf=()=>{bm.classList.toggle("off",!cfg.m);bs.classList.toggle("off",!cfg.s);bm.setAttribute("aria-pressed",!!cfg.m);bs.setAttribute("aria-pressed",!!cfg.s);bs.firstChild.textContent=cfg.s?"🔊":"🔇"};rf();
    bm.onclick=e=>{cfg.m=cfg.m?0:1;save();apply();rf();e.currentTarget.blur()};bs.onclick=e=>{cfg.s=cfg.s?0:1;save();apply();rf();e.currentTarget.blur();cfg.s&&setTimeout(()=>play("chip"),30)}}
  const api={level(){if(!an)return 0;const d=new Float32Array(an.fftSize);an.getFloatTimeDomainData(d);let q=0;for(const v of d)q+=v*v;return Math.sqrt(q/d.length)},get state(){return ac&&ac.state},play,spinStart,spinStop,get cfg(){return cfg},get on(){return ready},unlock};
  window.__snd=api;return api}
