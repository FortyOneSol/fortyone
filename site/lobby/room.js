// 41 casino: room dressing + watch-only trading floor. See /lobby/CREDITS.txt
const $=id=>document.getElementById(id);
export async function init(C){
  const {T,L,scene,pl,X,P,tex,txt,frameFns,enterGame,leaveGame,leaveHooks,hud,cam}=C;
  await new Promise(r=>{const f=()=>window.__lobbyReady?r():setTimeout(f,60);f()});
  const rep=(t,rx,ry)=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);return t};
  const lam=(c,o)=>new T.MeshLambertMaterial({color:c,...o}),bas=(c,o)=>new T.MeshBasicMaterial({color:c,toneMapped:!1,...o}),phg=(c,o)=>new T.MeshPhongMaterial({color:c,specular:0x999999,shininess:55,...o});
  const box=(w,h,d,m,x,y,z,p=scene)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o};
  const plane=(w,h,m,x,y,z,ry=0,rx=0,p=scene,ru=1,rv=1)=>{const g=new T.PlaneGeometry(w,h);if(ru!==1||rv!==1){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*ru,uv.getY(i)*rv)}const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,0);p.add(o);return o};
  const noise=(x,w,h,n,a)=>{for(let i=0;i<n;i++){x.fillStyle=Math.random()<.5?"rgba(255,255,255,"+a+")":"rgba(0,0,0,"+a+")";x.fillRect(Math.random()*w,Math.random()*h,1.5,1.5)}};
  const hex=n=>"#"+n.toString(16).padStart(6,"0");
  // ---------- textures (all canvas generated) ----------
  const carpetT=(base,a1,a2)=>rep(tex(256,256,(x,w,h)=>{x.fillStyle=base;x.fillRect(0,0,w,h);x.strokeStyle=a1;x.lineWidth=5;x.beginPath();x.moveTo(128,8);x.lineTo(248,128);x.lineTo(128,248);x.lineTo(8,128);x.closePath();x.stroke();x.lineWidth=2;x.strokeStyle=a2;x.beginPath();x.moveTo(128,38);x.lineTo(218,128);x.lineTo(128,218);x.lineTo(38,128);x.closePath();x.stroke();x.fillStyle=a2;x.beginPath();x.moveTo(128,96);x.lineTo(160,128);x.lineTo(128,160);x.lineTo(96,128);x.closePath();x.fill();x.fillStyle=a1;for(const [cx,cy] of[[0,0],[256,0],[0,256],[256,256]]){x.beginPath();x.arc(cx,cy,26,0,7);x.fill();x.fillStyle=base;x.beginPath();x.arc(cx,cy,14,0,7);x.fill();x.fillStyle=a1}noise(x,w,h,5000,.1)}),1,1);
  const paperT=rep(tex(256,256,(x,w,h)=>{x.fillStyle="#2b0f48";x.fillRect(0,0,w,h);x.strokeStyle="rgba(246,211,107,.22)";x.lineWidth=2;for(const [ox,oy] of[[0,0],[128,128]]){x.beginPath();x.moveTo(ox+64,oy+8);x.lineTo(ox+120,oy+64);x.lineTo(ox+64,oy+120);x.lineTo(ox+8,oy+64);x.closePath();x.stroke();x.fillStyle="rgba(255,62,165,.28)";x.beginPath();x.arc(ox+64,oy+64,10,0,7);x.fill();x.fillStyle="rgba(122,44,255,.35)";x.beginPath();x.ellipse(ox+64,oy+64,5,26,0,0,7);x.fill();x.beginPath();x.ellipse(ox+64,oy+64,26,5,0,0,7);x.fill()}noise(x,w,h,2500,.06)}),1,1);
  const woodDraw=(x,w,h,base,dark)=>{x.fillStyle=base;x.fillRect(0,0,w,h);for(let i=0;i<70;i++){x.strokeStyle="rgba("+dark+","+(.05+Math.random()*.12)+")";x.lineWidth=1+Math.random()*2;const y=Math.random()*h;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(w*.3,y+Math.random()*8-4,w*.7,y+Math.random()*8-4,w,y+Math.random()*6-3);x.stroke()}};
  const wainT=rep(tex(256,256,(x,w,h)=>{woodDraw(x,w,h,"#4a2418","20,8,4");x.lineWidth=6;x.strokeStyle="#2a120b";x.strokeRect(22,26,w-44,h-52);x.lineWidth=3;x.strokeStyle="#7a4a30";x.strokeRect(30,34,w-60,h-68);x.fillStyle="rgba(0,0,0,.18)";x.fillRect(34,38,w-68,h-76)}),1,1);
  const deskT=rep(tex(256,256,(x,w,h)=>{woodDraw(x,w,h,"#b9895a","90,55,25")}),1,1);
  const ceilT=rep(tex(256,256,(x,w,h)=>{x.fillStyle="#2a1236";x.fillRect(0,0,w,h);x.fillStyle="#1d0c28";x.fillRect(18,18,w-36,h-36);x.strokeStyle="#c9a24a";x.lineWidth=3;x.strokeRect(18,18,w-36,h-36);x.lineWidth=8;x.strokeStyle="#4a2a1a";x.strokeRect(4,4,w-8,h-8);noise(x,w,h,1500,.08)}),1,1);
  const tileT=rep(tex(256,256,(x,w,h)=>{x.fillStyle="#cfc9c0";x.fillRect(0,0,w,h);x.strokeStyle="#8d867c";x.lineWidth=4;x.strokeRect(0,0,w,h);noise(x,w,h,4000,.12)}),1,1);
  const glowT=tex(128,128,(x,w,h)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,"rgba(255,228,170,.95)");g.addColorStop(.3,"rgba(255,190,110,.4)");g.addColorStop(1,"rgba(255,160,80,0)");x.fillStyle=g;x.fillRect(0,0,w,h)});
  const glowSp=()=>{const s=new T.Sprite(new T.SpriteMaterial({map:glowT,blending:T.AdditiveBlending,depthWrite:!1,transparent:!0,toneMapped:!1,fog:!1}));return s};
  const poolM=new T.MeshBasicMaterial({map:glowT,blending:T.AdditiveBlending,depthWrite:!1,transparent:!0,toneMapped:!1,opacity:.55});
  const logoTex=await new Promise(r=>new T.TextureLoader().load("/lobby/logo-256.webp",t=>{t.colorSpace=T.SRGBColorSpace;r(t)},void 0,()=>r(null)));
  const logoImg=new Image();logoImg.src="/lobby/logo-256.webp";
  const gold=phg(0xe0b040,{emissive:0x3a2800}),woodRail=phg(0x5a2e1a,{shininess:35}),warm=bas(0xffe2b0);
  const wallOut=lam(0x2a1442);
  // ---------- wall dressing ----------
  function dress(ax,az,bx,bz,H,nx,nz,pap=paperT){const len=Math.hypot(bx-ax,bz-az),g=new T.Group();g.position.set((ax+bx)/2,0,(az+bz)/2);g.rotation.y=Math.atan2(nx,nz);scene.add(g);
    plane(len,H-1.55,new T.MeshLambertMaterial({map:pap,emissive:0x2a1040,emissiveMap:pap,emissiveIntensity:.5}),0,1.4+(H-1.55)/2,.01,0,0,g,len/2,(H-1.55)/2);
    plane(len,1.32,new T.MeshLambertMaterial({map:wainT,emissive:0x331a10,emissiveMap:wainT,emissiveIntensity:.5}),0,.66,.04,0,0,g,len/1.2,1);
    box(len,.08,.12,woodRail,0,1.34,.06,g);box(len,.2,.1,woodRail,0,.1,.05,g);box(len,.16,.16,woodRail,0,H-.08,.08,g);box(len,.03,.18,gold,0,H-.2,.07,g);return g}
  // ---------- arcade ----------
  const oldFloor=scene.children.find(o=>o.geometry&&o.geometry.type==="PlaneGeometry"&&o.geometry.parameters.width===30&&o.geometry.parameters.height===37);oldFloor&&(oldFloor.visible=!1);
  const cA=carpetT("#3b0f45","#c9a24a","#ff3ea5");plane(30,37,new T.MeshBasicMaterial({map:cA,color:0xc8b8c8}),0,.012,-19.5,0,-Math.PI/2,scene,12.5,15.4);
  dress(-15,-1,-15,-37.9,8,1,0);dress(15,-1,15,-15.3,8,-1,0);dress(15,-18.7,15,-37.9,8,-1,0);dress(-15,-37.9,-3,-37.9,8,0,1);dress(3,-37.9,15,-37.9,8,0,1);
  plane(30,37,new T.MeshBasicMaterial({map:ceilT,color:0xb09a9a}),0,7.985,-19.5,0,Math.PI/2,scene,15,18.5);
  const dl=[];for(const x of[-9,-3,3,9])for(const z of[-4,-10,-16,-22,-28,-34])dl.push([x,z]);
  const mkInst=(geo,mat,pts,fn)=>{const m=new T.InstancedMesh(geo,mat,pts.length),M=new T.Matrix4();pts.forEach((p,i)=>{fn(M,p,i);m.setMatrixAt(i,M)});m.instanceMatrix.needsUpdate=!0;m.computeBoundingSphere();m.frustumCulled=!1;scene.add(m);return m};
  mkInst(new T.CircleGeometry(.17,16).rotateX(Math.PI/2),warm,dl,(M,p)=>M.makeTranslation(p[0],7.975,p[1]));
  for(const z of[-8,-19,-30]){const g=new T.Group();g.position.set(0,6.6,z);scene.add(g);const r1=new T.Mesh(new T.TorusGeometry(.85,.035,6,28),gold);r1.rotation.x=Math.PI/2;g.add(r1);const r2=new T.Mesh(new T.TorusGeometry(.48,.03,6,24),gold);r2.rotation.x=Math.PI/2;r2.position.y=.2;g.add(r2);const ch=new T.Mesh(new T.CylinderGeometry(.02,.02,1.5,6),gold);ch.position.y=.85;g.add(ch);
    const pts=[];for(let i=0;i<12;i++)pts.push([Math.cos(i/12*6.283)*.85,0,Math.sin(i/12*6.283)*.85]);for(let i=0;i<6;i++)pts.push([Math.cos(i/6*6.283)*.48,.2,Math.sin(i/6*6.283)*.48]);
    const bm=new T.InstancedMesh(new T.SphereGeometry(.055,8,6),warm,pts.length),M=new T.Matrix4();pts.forEach((p,i)=>{M.makeTranslation(p[0],p[1]+.07,p[2]);bm.setMatrixAt(i,M)});g.add(bm);bm.frustumCulled=!1;
    const sp=glowSp();sp.scale.setScalar(4);sp.position.y=.1;g.add(sp);plane(8,8,poolM,0,.03,z,0,-Math.PI/2)}
  function sconce(x,y,z,ry,size=1.6){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;scene.add(g);box(.14,.36,.04,gold,0,0,.02,g);const sh=new T.Mesh(new T.ConeGeometry(.12,.22,10,1,!0),bas(0xffd9a0,{side:T.DoubleSide}));sh.position.set(0,.16,.13);g.add(sh);const sp=glowSp();sp.scale.setScalar(size);sp.position.set(0,.12,.18);g.add(sp)}
  for(const z of[-4,-22,-34]){sconce(-14.95,3.3,z,Math.PI/2);sconce(14.95,3.3,z,-Math.PI/2)}
  // plants
  const plants=[];const plantAt=(x,z,s=1)=>{plants.push([x,z,s]);P(x-.35*s,x+.35*s,z-.35*s,z+.35*s)};
  [[-13.8,-3.2],[13.8,-3.2],[-13.8,-36.6],[13.8,-36.6],[16.4,-8.4],[16.4,-25.6],[32.2,-8.4],[32.2,-25.6]].forEach(p=>plantAt(p[0],p[1],1));
  {const pm=new T.InstancedMesh(new T.CylinderGeometry(.3,.22,.5,14),phg(0x2a1a3a,{shininess:80}),plants.length),M=new T.Matrix4();plants.forEach((p,i)=>{M.makeTranslation(p[0],.25,p[1]);pm.setMatrixAt(i,M)});pm.frustumCulled=!1;scene.add(pm);
    const N=16,lm=new T.InstancedMesh(new T.ConeGeometry(.1,1.1,5).translate(0,.55,0),lam(0xffffff),plants.length*N),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),Sc=new T.Vector3(),c1=new T.Color(0x2f8a3a),c2=new T.Color(0x1d6a35);
    plants.forEach((p,i)=>{for(let j=0;j<N;j++){const yaw=j/N*6.283+Math.random(),tilt=.25+Math.random()*.7,s=.7+Math.random()*.7;E.set(tilt,yaw,0,"YXZ");Q.setFromEuler(E);V.set(p[0],.5,p[1]);Sc.set(1,s,1);M.compose(V,Q,Sc);lm.setMatrixAt(i*N+j,M);lm.setColorAt(i*N+j,j%2?c1:c2)}});lm.frustumCulled=!1;scene.add(lm)}
  // marquee bulbs along crown
  const mb=[];for(let z=-2;z>-37;z-=1.25){mb.push([-14.85,7.5,z]);mb.push([14.85,7.5,z])}
  const mbm=mkInst(new T.SphereGeometry(.05,8,6),new T.MeshBasicMaterial({toneMapped:!1}),mb,(M,p)=>M.makeTranslation(p[0],p[1],p[2]));
  const cols=[0xff3ea5,0xb6ff00,0xffe53b].map(c=>new T.Color(c)),dim=new T.Color(0x3a2a20);let lt=-1;
  frameFns.push((dt,t)=>{const k=Math.floor(t*4);if(k!==lt){lt=k;for(let i=0;i<mb.length;i++)mbm.setColorAt(i,(i>>1)%3===k%3?cols[(i>>1)%3]:dim);mbm.instanceColor.needsUpdate=!0}});
  // doorway to the trading floor
  const jg=gold;box(.3,4.2,.3,jg,14.85,2.1,-18.85);box(.3,4.2,.3,jg,14.85,2.1,-15.15);box(.34,.3,3.9,jg,14.85,4.25,-17);
  const sg=tex(1024,300,(x,w,h)=>{x.beginPath();x.roundRect(10,10,w-20,h-20,40);x.fillStyle="#14081f";x.fill();x.lineWidth=14;x.strokeStyle="#b6ff00";x.shadowColor="#b6ff00";x.shadowBlur=22;x.stroke();x.shadowBlur=0;txt(x,"41 TRADING FLOOR",w/2,h*.42,86,"#b6ff00","#7a2cff");x.font='700 36px "Space Mono", monospace';x.fillStyle="#ff3ea5";x.textAlign="center";x.fillText("this way · watch only",w/2,h*.8)});
  plane(3.6,1.05,new T.MeshBasicMaterial({map:sg,transparent:!0,toneMapped:!1}),14.93,5.9,-17,-Math.PI/2);
  // ---------- trading floor ----------
  const X0=15,X1=33,Z0=-27,Z1=-7,H=4.6,CX=(X0+X1)/2,CZ=(Z0+Z1)/2;
  box(.5,H+.4,20.5,wallOut,33.25,H/2,-17);box(18.5,H+.4,.5,wallOut,24.25,H/2,-27.25);box(18.5,H+.4,.5,wallOut,24.25,H/2,-6.75);
  P(33,33.5,-27.5,-6.5);P(15,33.5,-27.5,-27);P(15.5,33.5,-7,-6.5);
  const cT=carpetT("#1f1b30","#4a3f78","#b6ff00");plane(18,20,new T.MeshBasicMaterial({map:cT,color:0xb9b2c8}),CX,.012,CZ,0,-Math.PI/2,scene,7.5,8.3);
  dress(15.5,-7.5,15.5,-15.3,H,1,0);dress(15.5,-18.7,15.5,-26.6,H,1,0);dress(33,-26.6,33,-7.4,H,-1,0);dress(15.6,-27,33,-27,H,0,1);dress(15.6,-7,33,-7,H,0,-1);
  plane(18,20,new T.MeshBasicMaterial({map:tileT,color:0x8a8078}),CX,H-.01,CZ,0,Math.PI/2,scene,7.5,8.3);
  const tl=[];for(const x of[19.5,23.5,27.5,31])for(const z of[-10.5,-14.5,-19.5,-23.5])tl.push([x,z]);
  mkInst(new T.PlaneGeometry(1.2,.6).rotateX(Math.PI/2),bas(0xfff0d8),tl,(M,p)=>M.makeTranslation(p[0],H-.03,p[1]));
  for(const p of tl){const s=glowSp();s.scale.set(2.6,2.6,1);s.position.set(p[0],H-.4,p[1]);scene.add(s)}
  const lime=bas(0xb6ff00),pink=bas(0xff3ea5);box(18,.05,.08,lime,CX,H-.12,-26.9);box(18,.05,.08,pink,CX,H-.12,-7.1);box(.08,.05,20,lime,32.9,H-.12,CZ);
  for(const x of[19,24,29]){sconce(x,2.7,-26.95,0,1.5);sconce(x,2.7,-7.05,Math.PI,1.5)}
  // floor emblem + poster (coin logo upright)
  if(logoTex){const fm=new T.MeshBasicMaterial({map:logoTex,transparent:!0,toneMapped:!1,depthWrite:!1});const em=plane(2.2,2.2,fm,17.6,.03,-17,0,-Math.PI/2);em.rotation.set(-Math.PI/2,0,-Math.PI/2);
    plane(1.7,1.7,fm,24,2.7,-26.93,0,0);}
  box(2.1,2.1,.06,gold,24,2.7,-26.98);
  plane(3.2,.5,new T.MeshBasicMaterial({transparent:!0,toneMapped:!1,map:tex(512,80,(x,w,h)=>txt(x,"41 TRADING FLOOR",w/2,h/2,40,"#b6ff00","#14081f"))}),24,1.55,-26.93,0,0);
  // screens (canvas) + data
  const CAN=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return{c,x:c.getContext("2d"),t}};
  const SYMS={BTC:{name:"BTC / USD",p:"BTC-USD"},GOLD:{name:"GOLD · PAXG",p:"PAXG-USD"},SOL:{name:"SOL / USD",p:"SOL-USD"},ETH:{name:"ETH / USD",p:"ETH-USD"}};
  const data={},scr={};for(const k of[...Object.keys(SYMS),"BRAND"])scr[k]=CAN(512,320);
  const fmt=v=>v>=1000?v.toLocaleString("en-US",{maximumFractionDigits:0}):v.toFixed(2);
  const mono=(s,w=700)=>w+" "+s+'px "Space Mono", monospace';
  function candles(x,d,X0,Y0,W,Hh){const lo=Math.min(...d.map(c=>c.l)),hi=Math.max(...d.map(c=>c.h)),sy=v=>Y0+Hh-(v-lo)/((hi-lo)||1)*Hh,bw=W/d.length;x.strokeStyle="rgba(255,255,255,.07)";x.lineWidth=1;for(let i=0;i<=4;i++){x.beginPath();x.moveTo(X0,Y0+Hh*i/4);x.lineTo(X0+W,Y0+Hh*i/4);x.stroke()}d.forEach((c,i)=>{const up=c.c>=c.o,col=up?"#2ee59d":"#ff4d6d",cx=X0+i*bw+bw/2;x.strokeStyle=col;x.lineWidth=1;x.beginPath();x.moveTo(cx,sy(c.h));x.lineTo(cx,sy(c.l));x.stroke();x.fillStyle=col;const y1=sy(Math.max(c.o,c.c)),y2=sy(Math.min(c.o,c.c));x.fillRect(cx-bw*.35,y1,bw*.7,Math.max(1.5,y2-y1))})}
  function drawSym(k){const s=scr[k],x=s.x,w=512,h=320;x.fillStyle="#0b0f17";x.fillRect(0,0,w,h);x.fillStyle="#121a28";x.fillRect(0,0,w,58);x.fillStyle="#b6ff00";x.font=mono(24);x.textAlign="left";x.textBaseline="middle";x.fillText(SYMS[k].name,16,30);const d=data[k];
    if(!d){x.fillStyle="#7d8aa5";x.font=mono(22,400);x.textAlign="center";x.fillText("connecting…",w/2,h/2);s.t.needsUpdate=!0;return}
    const last=d[d.length-1].c,first=d[0].o,ch=(last/first-1)*100;x.textAlign="right";x.fillStyle="#fff";x.font=mono(28);x.fillText(fmt(last),w-16,22);x.fillStyle=ch>=0?"#2ee59d":"#ff4d6d";x.font=mono(16);x.fillText((ch>=0?"+":"")+ch.toFixed(2)+"% 24h",w-16,46);candles(x,d,14,72,w-28,210);x.fillStyle="#7d8aa5";x.font=mono(13,400);x.textAlign="left";x.fillText("● live · 15m · watch only",16,306);s.t.needsUpdate=!0}
  function drawBrand(){const s=scr.BRAND,x=s.x,w=512,h=320;const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,"#2b0f55");g.addColorStop(1,"#0d0620");x.fillStyle=g;x.fillRect(0,0,w,h);if(logoImg.complete&&logoImg.naturalWidth)x.drawImage(logoImg,w/2-70,26,140,140);txt(x,"41 TRADING FLOOR",w/2,210,44,"#b6ff00","#7a2cff");x.fillStyle="#fff7e6";x.font=mono(18,400);x.textAlign="center";x.fillText("watch only. no trading.",w/2,262);s.t.needsUpdate=!0}
  // big wall display
  const BD=CAN(1536,512);
  function drawBig(){const x=BD.x,w=1536,h=512;const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,"#1b0a38");g.addColorStop(1,"#080414");x.fillStyle=g;x.fillRect(0,0,w,h);if(logoImg.complete&&logoImg.naturalWidth)x.drawImage(logoImg,60,60,260,260);txt(x,"41",190,400,90,"#b6ff00","#7a2cff");x.fillStyle="#fff7e6";x.font=mono(28,400);x.textAlign="center";x.fillText("trading floor · watch only",190,470);
    const ks=Object.keys(SYMS);ks.forEach((k,i)=>{const X1=400+(i%2)*560,Y1=30+Math.floor(i/2)*240,W1=530,H1=215;x.fillStyle="rgba(255,255,255,.05)";x.beginPath();x.roundRect(X1,Y1,W1,H1,18);x.fill();x.fillStyle="#b6ff00";x.font=mono(32);x.textAlign="left";x.fillText(SYMS[k].name,X1+20,Y1+38);const d=data[k];if(!d){x.fillStyle="#7d8aa5";x.font=mono(26,400);x.fillText("connecting…",X1+20,Y1+110);return}
      const last=d[d.length-1].c,ch=(last/d[0].o-1)*100;x.fillStyle="#fff";x.font=mono(44);x.textAlign="right";x.fillText(fmt(last),X1+W1-20,Y1+44);x.fillStyle=ch>=0?"#2ee59d":"#ff4d6d";x.font=mono(24);x.fillText((ch>=0?"+":"")+ch.toFixed(2)+"%",X1+W1-20,Y1+80);
      const lo=Math.min(...d.map(c=>c.c)),hi=Math.max(...d.map(c=>c.c));x.strokeStyle=ch>=0?"#2ee59d":"#ff4d6d";x.lineWidth=3;x.beginPath();d.forEach((c,j)=>{const px=X1+20+j/(d.length-1)*(W1-40),py=Y1+H1-18-(c.c-lo)/((hi-lo)||1)*(H1-110);j?x.lineTo(px,py):x.moveTo(px,py)});x.stroke()});
    BD.t.needsUpdate=!0}
  // ticker tape
  const TK=CAN(4096,64);TK.t.wrapS=TK.t.wrapT=T.RepeatWrapping;
  function drawTape(){const x=TK.x;let unit="";for(const k of Object.keys(SYMS)){const d=data[k];if(d){const l=d[d.length-1].c,ch=(l/d[0].o-1)*100;unit+=k+" "+fmt(l)+" "+(ch>=0?"▲":"▼")+Math.abs(ch).toFixed(2)+"%   ·   "}}unit+="41   ·   WATCH ONLY. NO TRADING.   ·   ";x.font=mono(40);const wu=x.measureText(unit).width,n=Math.max(1,Math.round(4096/wu)),sx=4096/(wu*n);x.fillStyle="#0b0614";x.fillRect(0,0,4096,64);x.save();x.scale(sx,1);x.fillStyle="#ffb82b";x.textBaseline="middle";x.textAlign="left";for(let i=0;i<n;i++)x.fillText(unit,i*wu,34);x.restore();TK.t.needsUpdate=!0;TK.t.repeat.set(16/(4096/183*(1)),1)}
  TK.t.repeat.set(.3,1);
  const bigM=new T.MeshBasicMaterial({map:BD.t,toneMapped:!1});plane(8.4,2.8,bigM,32.9,2.78,-17,-Math.PI/2);box(.1,3.0,8.6,lam(0x08080a),33.02,2.78,-17);
  plane(16,.34,new T.MeshBasicMaterial({map:TK.t,toneMapped:!1}),32.9,4.33,-17,-Math.PI/2);
  frameFns.push(dt=>{TK.t.offset.x-=dt*.012});
  drawBrand();drawBig();drawTape();Object.keys(SYMS).forEach(drawSym);
  logoImg.onload=()=>{drawBrand();drawBig()};
  // ---------- desks (instanced) ----------
  const col=new Map(),V3=new T.Vector3(),Q=new T.Quaternion(),E=new T.Euler(),ONE=new T.Vector3(1,1,1);
  const add=(key,geo,mat,m)=>{let e=col.get(key);if(!e)col.set(key,e={geo,mat,ms:[]});e.ms.push(m)};
  const mat4=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(V3.clone().set(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),ONE);
  const sub=(b,x,y,z,rx=0,ry=0,rz=0)=>b.clone().multiply(mat4(x,y,z,rx,ry,rz));
  const alu=phg(0xc7cace),black=lam(0x060607),chairM=lam(0x2b2733),deskM=new T.MeshLambertMaterial({map:deskT,emissive:0x2a1a0e,emissiveMap:deskT,emissiveIntensity:.35}),legM=lam(0x26262c),mouseM=phg(0xe4e6ea);
  const keyT=tex(256,80,(x,w,h)=>{x.fillStyle="#cfd2d6";x.fillRect(0,0,w,h);x.fillStyle="#f3f4f6";for(let r=0;r<5;r++)for(let c=0;c<14;c++){x.fillRect(8+c*17.2,8+r*13.2,15,11)}});
  const G={foot:new T.BoxGeometry(.22,.012,.17),neck:new T.BoxGeometry(.1,.3,.012),body:new T.BoxGeometry(.62,.375,.016),bez:new T.PlaneGeometry(.6,.355),scr:new T.PlaneGeometry(.572,.325),top:new T.BoxGeometry(.95,.04,2.4),leg:new T.BoxGeometry(.85,.72,.04),key:new T.PlaneGeometry(.4,.125),kb:new T.BoxGeometry(.13,.014,.42),mouse:new T.SphereGeometry(.5,12,8).scale(.1,.035,.058),seat:new T.BoxGeometry(.52,.07,.52),back:new T.BoxGeometry(.06,.5,.46),stem:new T.CylinderGeometry(.03,.03,.4,8),base:new T.CylinderGeometry(.3,.3,.04,16),arm:new T.BoxGeometry(.28,.03,.05)};
  const keyM=new T.MeshBasicMaterial({map:keyT,toneMapped:!1}),scrM={};for(const k of Object.keys(scr))scrM[k]=new T.MeshBasicMaterial({map:scr[k].t,toneMapped:!1});
  const rows=[19.2,23.8,28.4],zs=[-24.2,-20.6,-13.4,-9.8],plan=[[3,2,3,2],[2,3,2,3],[3,2,3,2]],order=["BTC","GOLD","ETH","SOL","BRAND"];let sc=0;const desks=[];
  rows.forEach((rx,ri)=>zs.forEach((dz,zi)=>{const n=plan[ri][zi];
    add("top",G.top,deskM,mat4(rx,.74,dz));add("leg",G.leg,legM,mat4(rx,.37,dz-1.1));add("leg",G.leg,legM,mat4(rx,.37,dz+1.1));
    const mx=rx+.3;let tab0=-1;const SYMTAB={BTC:1,GOLD:2,SOL:3,ETH:4,BRAND:0};for(let s=0;s<n;s++){const off=(s-(n-1)/2)*.66,yaw=-Math.PI/2+(n>1?-(s-(n-1)/2)*.28:0);const bz=dz+off,b=mat4(mx+Math.abs(off)*.1,.76,bz,0,yaw,0);
      add("foot",G.foot,alu,sub(b,0,.006,0));add("neck",G.neck,alu,sub(b,0,.17,-.04,-.12));add("body",G.body,alu,sub(b,0,.47,-.05));add("bez",G.bez,black,sub(b,0,.47,-.0415));
      const sym=order[(sc++*2+ri)%5===4&&false?0:(sc-1+ri)%5];tab0<0&&(tab0=SYMTAB[sym]||0);add("scr:"+sym,G.scr,scrM[sym],sub(b,0,.47,-.0408))}
    add("kb",G.kb,alu,mat4(rx-.15,.767,dz));add("key",G.key,keyM,mat4(rx-.15,.7745,dz,-Math.PI/2,0,0).multiply(mat4(0,0,0,0,0,Math.PI/2)));add("mouse",G.mouse,mouseM,mat4(rx-.15,.79,dz+.42));
    const cx=rx-.95,yw=(Math.random()-.5)*.4,cb=mat4(cx,0,dz,0,yw,0);add("seat",G.seat,chairM,sub(cb,0,.5,0));add("back",G.back,chairM,sub(cb,-.26,.8,0,0,0,-.12));add("stem",G.stem,legM,sub(cb,0,.28,0));add("base",G.base,legM,sub(cb,0,.04,0));add("arm",G.arm,legM,sub(cb,0,.68,.28));add("arm",G.arm,legM,sub(cb,0,.68,-.28));
    P(rx-.5,rx+.5,dz-1.2,dz+1.2);desks.push({x:rx,z:dz,cx,mx,tab:tab0});X.push({x:cx-.2,z:dz,r:1.5,label:"sit at desk",action:()=>sit({x:rx,z:dz,cx,mx,tab:tab0})})}));
  for(const [key,e] of col){const m=new T.InstancedMesh(e.geo,e.mat,e.ms.length);e.ms.forEach((M,i)=>m.setMatrixAt(i,M));m.instanceMatrix.needsUpdate=!0;m.computeBoundingSphere();m.frustumCulled=!1;e.mat.transparent=!1;e.mat.opacity=1;e.mat.depthWrite=!0;m.name="desk:"+key;scene.add(m)}
  // ---------- sit + live charts ----------
  const TABS=[["$41 live chart","C41"],["BTC","COINBASE:BTCUSD"],["GOLD","OANDA:XAUUSD"],["SOL","COINBASE:SOLUSD"],["ETH","COINBASE:ETHUSD"],["S&P","FOREXCOM:SPXUSD"],["NASDAQ","FOREXCOM:NSXUSD"]];
  const tvUrl=s=>"https://www.tradingview-widget.com/embed-widget/advanced-chart/?locale=en&_="+Date.now()+"#"+encodeURIComponent(JSON.stringify({autosize:!0,symbol:s,interval:"15",timezone:"America/New_York",theme:"dark",style:"1",hide_side_toolbar:!0,allow_symbol_change:!1,save_image:!1,calendar:!1,hide_volume:!0,support_host:"https://www.tradingview.com"}));
  let cur=null;
  function sit(d){cur=d;const wide=innerWidth>=900&&innerWidth>innerHeight;enterGame("desk",new T.Vector3(d.cx-.05,1.25,d.z),new T.Vector3(d.mx,1.0,d.z+(wide?1.2:0)),[56,78]);
    const t0=0;hud.className="ghud tv";hud.innerHTML='<div class="gt">41 trading floor <span class="tag pk">watch only</span></div><div class="tvtabs">'+TABS.map((t,i)=>'<button data-i="'+i+'" class="'+(i===t0?"sel":"")+'">'+t[0]+'</button>').join("")+'</div><div class="tvf" id="tvF"></div><div class="gb"><button class="btn ghost" id="gLeave">stand up</button></div><div class="fine">watch only. no trading. no orders, no wallet. charts by TradingView. not financial advice.</div>';
    const selTab=i=>{hud.querySelectorAll(".tvtabs button").forEach(x=>x.classList.toggle("sel",+x.dataset.i===i));const h0=hud.querySelector("#tvF");if(TABS[i][1]==="C41"){h0.innerHTML="";const c=document.createElement("iframe");c.id="tvIf";c.className="c41chart";c.title="$41 live chart";c.loading="lazy";c.referrerPolicy="no-referrer";c.setAttribute("sandbox","allow-scripts allow-same-origin allow-popups");c.src="https://www.geckoterminal.com/solana/pools/DYmipLGVDvJTJvm7SgHFVMyWw7su4iqpoCJvuZJtEqhg?embed=1&info=0&swaps=0&grayscale=0&light_chart=0";h0.appendChild(c);return}const f=document.createElement("iframe");f.id="tvIf";f.title="live chart: "+TABS[i][0];f.referrerPolicy="no-referrer";f.setAttribute("sandbox","allow-scripts allow-same-origin allow-popups");f.dataset.sym=TABS[i][1];f.src=tvUrl(TABS[i][1])+"";const h=hud.querySelector("#tvF");h.innerHTML="";h.appendChild(f)};selTab(t0);hud.querySelector("#gLeave").onclick=leaveGame;hud.querySelectorAll(".tvtabs button").forEach(b=>b.onclick=()=>{hud.querySelectorAll(".tvtabs button").forEach(x=>x.classList.toggle("sel",x===b));selTab(+b.dataset.i)})}
  leaveHooks.desk=()=>{if(cur){pl.x=cur.cx-1.0;pl.z=cur.z;pl.yaw=-Math.PI/2;pl.pitch=.05}};
  // live data (starts when the player gets near the trading floor)
  let started=!1;async function pull(){for(const k of Object.keys(SYMS)){try{const r=await fetch("https://api.exchange.coinbase.com/products/"+SYMS[k].p+"/candles?granularity=900");if(!r.ok)continue;const j=await r.json();if(Array.isArray(j)&&j.length>10){data[k]=j.slice(0,96).reverse().map(c=>({l:c[1],h:c[2],o:c[3],c:c[4]}));drawSym(k)}}catch(e){}}drawBig();drawTape()}
  let acc=0;frameFns.push(dt=>{acc+=dt;if(acc<1)return;acc=0;if(!started&&pl.x>8&&pl.z<-4&&pl.z>-30){started=!0;pull();setInterval(()=>{document.hidden||pull()},60000)}});
  window.__room={sit,desks,pull,data,drawSym,plane};
  import("/lobby/arcade.js").then(m=>m.init(C,{lam,bas,phg,box,plane,carpetT,ceilT,glowSp,glowT,logoImg,gold,warm,dress,sconce,mkInst,rep,noise})).catch(e=>console.error("arcade",e));
}
