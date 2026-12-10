// 41 compound: room dressing + trading floor (charts + jupiter perps links, 41 ATMs = jupiter plugin swap, bank/offerbook teller). See /lobby/CREDITS.txt
const $=id=>document.getElementById(id);
export async function init(C){
  const {T,L,scene,pl,X,P,tex,txt,frameFns,enterGame,leaveGame,leaveHooks,hud,cam,dealerKit}=C;
  await new Promise(r=>{const f=()=>window.__lobbyReady?r():setTimeout(f,60);f()});
  const rep=(t,rx,ry)=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);return t};
  const lam=(c,o)=>new T.MeshLambertMaterial({color:c,...o}),bas=(c,o)=>new T.MeshBasicMaterial({color:c,toneMapped:!1,...o}),phg=(c,o)=>new T.MeshPhongMaterial({color:c,specular:0x999999,shininess:55,...o});
  const box=(w,h,d,m,x,y,z,p=scene)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o};
  const plane=(w,h,m,x,y,z,ry=0,rx=0,p=scene,ru=1,rv=1)=>{const g=new T.PlaneGeometry(w,h);if(ru!==1||rv!==1){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*ru,uv.getY(i)*rv)}const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,0);p.add(o);return o};
  const noise=(x,w,h,n,a)=>{for(let i=0;i<n;i++){x.fillStyle=Math.random()<.5?"rgba(255,255,255,"+a+")":"rgba(0,0,0,"+a+")";x.fillRect(Math.random()*w,Math.random()*h,1.5,1.5)}};
  const hex=n=>"#"+n.toString(16).padStart(6,"0");
  // ---------- textures (all canvas generated) ----------
  /* polished stone tiles (was a patterned carpet) */const carpetT=(base,a1,a2)=>rep(tex(1024,1024,(x,w,h)=>{x.fillStyle=base;x.fillRect(0,0,w,h);for(let i=0;i<160;i++){const r=30+Math.random()*170,px=Math.random()*w,py=Math.random()*h,g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,Math.random()<.5?"rgba(255,255,255,.07)":"rgba(0,0,0,.06)");g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(px-r,py-r,2*r,2*r)}x.strokeStyle="rgba(0,0,0,.30)";x.lineWidth=5;x.strokeRect(2.5,2.5,w-5,h-5);x.beginPath();x.moveTo(w/2,0);x.lineTo(w/2,h);x.moveTo(0,h/2);x.lineTo(w,h/2);x.stroke();const dm=(cx,cy,r,c)=>{x.fillStyle=c;x.beginPath();x.moveTo(cx,cy-r);x.lineTo(cx+r,cy);x.lineTo(cx,cy+r);x.lineTo(cx-r,cy);x.closePath();x.fill()};dm(w/2,h/2,40,a1);dm(w/2,h/2,14,a2);for(const[cx,cy]of[[0,0],[w,0],[0,h],[w,h]])dm(cx,cy,40,a1);noise(x,w,h,30000,.04)}),1,1);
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
  const cA=carpetT("#d6cfc2","#c9a24a","#7ee000");plane(30,37,new T.MeshBasicMaterial({map:cA,color:0xe2ddd4}),0,.012,-19.5,0,-Math.PI/2,scene,12.5,15.4);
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
  const sg=tex(1024,300,(x,w,h)=>{x.beginPath();x.roundRect(10,10,w-20,h-20,40);x.fillStyle="#14081f";x.fill();x.lineWidth=14;x.strokeStyle="#b6ff00";x.shadowColor="#b6ff00";x.shadowBlur=22;x.stroke();x.shadowBlur=0;txt(x,"41 TRADING FLOOR",w/2,h*.42,86,"#b6ff00","#7a2cff");x.font='700 36px "Space Mono", monospace';x.fillStyle="#ff3ea5";x.textAlign="center";x.fillText("this way · trading room",w/2,h*.8)});
  plane(3.6,1.05,new T.MeshBasicMaterial({map:sg,transparent:!0,toneMapped:!1}),14.93,5.9,-17,-Math.PI/2);
  // ---------- trading floor (expanded ~1.8x; doorway at x~15 / z~-17 unchanged) ----------
  const X0=15,X1=38,Z0=-32,Z1=-4,H=4.6,CX=(X0+X1)/2,CZ=(Z0+Z1)/2,W=X1-X0,D=Z1-Z0;
  box(.5,H+.4,D+.5,wallOut,X1+.25,H/2,CZ);box(W+.5,H+.4,.5,wallOut,CX,H/2,Z0-.25);box(W+.5,H+.4,.5,wallOut,CX,H/2,Z1+.25);
  P(X1,X1+.5,Z0-.5,Z1+.5);P(X0,X1+.5,Z0-.5,Z0);P(X0+.5,X1+.5,Z1,Z1+.5);
  const cT=carpetT("#1f1b30","#4a3f78","#b6ff00");plane(W,D,new T.MeshBasicMaterial({map:cT,color:0xb9b2c8}),CX,.012,CZ,0,-Math.PI/2,scene,W/2.4,D/2.4);
  dress(15.5,Z1-.5,15.5,-15.3,H,1,0);dress(15.5,-18.7,15.5,Z0+.4,H,1,0);dress(X1,Z0+.4,X1,Z1-.4,H,-1,0);dress(15.6,Z0,X1,Z0,H,0,1);dress(15.6,Z1,X1,Z1,H,0,-1);
  plane(W,D,new T.MeshBasicMaterial({map:tileT,color:0x8a8078}),CX,H-.01,CZ,0,Math.PI/2,scene,W/2.4,D/2.4);
  const tl=[];for(const x of[18.5,22.5,26.5,30.5,34.5])for(const z of[-7.5,-12.5,-17.5,-22.5,-27.5])tl.push([x,z]);
  mkInst(new T.PlaneGeometry(1.2,.6).rotateX(Math.PI/2),bas(0xfff0d8),tl,(M,p)=>M.makeTranslation(p[0],H-.03,p[1]));
  for(const p of tl){const s=glowSp();s.scale.set(2.4,2.4,1);s.position.set(p[0],H-.4,p[1]);scene.add(s)}
  const lime=bas(0xb6ff00),pink=bas(0xff3ea5);box(W,.05,.08,lime,CX,H-.12,Z0+.1);box(W,.05,.08,pink,CX,H-.12,Z1-.1);box(.08,.05,D,lime,X1-.1,H-.12,CZ);
  for(const x of[19,24,29,34]){sconce(x,2.7,Z0+.05,0,1.5);sconce(x,2.7,Z1-.05,Math.PI,1.5)}
  if(logoTex){const fm=new T.MeshBasicMaterial({map:logoTex,transparent:!0,toneMapped:!1,depthWrite:!1});/* floor logo decal in front of the trading-room doorway removed */
    plane(1.7,1.7,fm,24,2.7,Z0+.07,0,0);}
  box(2.1,2.1,.06,gold,24,2.7,Z0+.02);
  plane(3.2,.5,new T.MeshBasicMaterial({transparent:!0,toneMapped:!1,map:tex(512,80,(x,w,h)=>txt(x,"41 TRADING FLOOR",w/2,h/2,40,"#b6ff00","#14081f"))}),24,1.55,Z0+.07,0,0);
  // screens (canvas) + data
  const CAN=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return{c,x:c.getContext("2d"),t}};
  const SYMS={BTC:{name:"BTC / USD",p:"BTC-USD"},GOLD:{name:"GOLD · PAXG",p:"PAXG-USD"},SOL:{name:"SOL / USD",p:"SOL-USD"},ETH:{name:"ETH / USD",p:"ETH-USD"}};
  const data={},scr={};for(const k of[...Object.keys(SYMS),"BRAND"])scr[k]=CAN(512,320);
  const fmt=v=>v>=1000?v.toLocaleString("en-US",{maximumFractionDigits:0}):v.toFixed(2);
  const mono=(s,w=700)=>w+" "+s+'px "Space Mono", monospace';
  function candles(x,d,X0,Y0,W,Hh){const lo=Math.min(...d.map(c=>c.l)),hi=Math.max(...d.map(c=>c.h)),sy=v=>Y0+Hh-(v-lo)/((hi-lo)||1)*Hh,bw=W/d.length;x.strokeStyle="rgba(255,255,255,.07)";x.lineWidth=1;for(let i=0;i<=4;i++){x.beginPath();x.moveTo(X0,Y0+Hh*i/4);x.lineTo(X0+W,Y0+Hh*i/4);x.stroke()}d.forEach((c,i)=>{const up=c.c>=c.o,col=up?"#2ee59d":"#ff4d6d",cx=X0+i*bw+bw/2;x.strokeStyle=col;x.lineWidth=1;x.beginPath();x.moveTo(cx,sy(c.h));x.lineTo(cx,sy(c.l));x.stroke();x.fillStyle=col;const y1=sy(Math.max(c.o,c.c)),y2=sy(Math.min(c.o,c.c));x.fillRect(cx-bw*.35,y1,bw*.7,Math.max(1.5,y2-y1))})}
  function drawSym(k){const s=scr[k],x=s.x,w=512,h=320;x.fillStyle="#0b0f17";x.fillRect(0,0,w,h);x.fillStyle="#121a28";x.fillRect(0,0,w,58);x.fillStyle="#b6ff00";x.font=mono(24);x.textAlign="left";x.textBaseline="middle";x.fillText(SYMS[k].name,16,30);const d=data[k];
    if(!d){x.fillStyle="#7d8aa5";x.font=mono(22,400);x.textAlign="center";x.fillText("connecting…",w/2,h/2);s.t.needsUpdate=!0;return}
    const last=d[d.length-1].c,first=d[0].o,ch=(last/first-1)*100;x.textAlign="right";x.fillStyle="#fff";x.font=mono(28);x.fillText(fmt(last),w-16,22);x.fillStyle=ch>=0?"#2ee59d":"#ff4d6d";x.font=mono(16);x.fillText((ch>=0?"+":"")+ch.toFixed(2)+"% 24h",w-16,46);candles(x,d,14,72,w-28,210);x.fillStyle="#7d8aa5";x.font=mono(13,400);x.textAlign="left";x.fillText("● live · 15m · charts",16,306);s.t.needsUpdate=!0}
  function drawBrand(){const s=scr.BRAND,x=s.x,w=512,h=320;const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,"#2b0f55");g.addColorStop(1,"#0d0620");x.fillStyle=g;x.fillRect(0,0,w,h);if(logoImg.complete&&logoImg.naturalWidth)x.drawImage(logoImg,w/2-70,26,140,140);txt(x,"41 TRADING FLOOR",w/2,210,44,"#b6ff00","#7a2cff");x.fillStyle="#fff7e6";x.font=mono(18,400);x.textAlign="center";x.fillText("charts here. trades open on jupiter.",w/2,262);s.t.needsUpdate=!0}
  // big wall display
  const BD=CAN(1536,512);
  function drawBig(){const x=BD.x,w=1536,h=512;const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,"#1b0a38");g.addColorStop(1,"#080414");x.fillStyle=g;x.fillRect(0,0,w,h);if(logoImg.complete&&logoImg.naturalWidth)x.drawImage(logoImg,60,60,260,260);txt(x,"41",190,400,90,"#b6ff00","#7a2cff");x.fillStyle="#fff7e6";x.font=mono(28,400);x.textAlign="center";x.fillText("trading floor · charts + jupiter",190,470);
    const ks=Object.keys(SYMS);ks.forEach((k,i)=>{const X1=400+(i%2)*560,Y1=30+Math.floor(i/2)*240,W1=530,H1=215;x.fillStyle="rgba(255,255,255,.05)";x.beginPath();x.roundRect(X1,Y1,W1,H1,18);x.fill();x.fillStyle="#b6ff00";x.font=mono(32);x.textAlign="left";x.fillText(SYMS[k].name,X1+20,Y1+38);const d=data[k];if(!d){x.fillStyle="#7d8aa5";x.font=mono(26,400);x.fillText("connecting…",X1+20,Y1+110);return}
      const last=d[d.length-1].c,ch=(last/d[0].o-1)*100;x.fillStyle="#fff";x.font=mono(44);x.textAlign="right";x.fillText(fmt(last),X1+W1-20,Y1+44);x.fillStyle=ch>=0?"#2ee59d":"#ff4d6d";x.font=mono(24);x.fillText((ch>=0?"+":"")+ch.toFixed(2)+"%",X1+W1-20,Y1+80);
      const lo=Math.min(...d.map(c=>c.c)),hi=Math.max(...d.map(c=>c.c));x.strokeStyle=ch>=0?"#2ee59d":"#ff4d6d";x.lineWidth=3;x.beginPath();d.forEach((c,j)=>{const px=X1+20+j/(d.length-1)*(W1-40),py=Y1+H1-18-(c.c-lo)/((hi-lo)||1)*(H1-110);j?x.lineTo(px,py):x.moveTo(px,py)});x.stroke()});
    BD.t.needsUpdate=!0}
  // ticker tape
  const TK=CAN(4096,64);TK.t.wrapS=TK.t.wrapT=T.RepeatWrapping;
  function drawTape(){const x=TK.x;let unit="";for(const k of Object.keys(SYMS)){const d=data[k];if(d){const l=d[d.length-1].c,ch=(l/d[0].o-1)*100;unit+=k+" "+fmt(l)+" "+(ch>=0?"▲":"▼")+Math.abs(ch).toFixed(2)+"%   ·   "}}unit+="41   ·   CHARTS HERE. TRADES OPEN ON JUPITER.   ·   ";x.font=mono(40);const wu=x.measureText(unit).width,n=Math.max(1,Math.round(4096/wu)),sx=4096/(wu*n);x.fillStyle="#0b0614";x.fillRect(0,0,4096,64);x.save();x.scale(sx,1);x.fillStyle="#ffb82b";x.textBaseline="middle";x.textAlign="left";for(let i=0;i<n;i++)x.fillText(unit,i*wu,34);x.restore();TK.t.needsUpdate=!0;TK.t.repeat.set(16/(4096/183*(1)),1)}
  TK.t.repeat.set(.3,1);
  const bigM=new T.MeshBasicMaterial({map:BD.t,toneMapped:!1});plane(10.5,2.8,bigM,X1-.1,2.78,CZ,-Math.PI/2);box(.1,3.0,11,lam(0x08080a),X1+.02,2.78,CZ);
  box(.04,3.2,11.3,gold,X1-.05,2.78,CZ);plane(20,.34,new T.MeshBasicMaterial({map:TK.t,toneMapped:!1}),X1-.1,4.33,CZ,-Math.PI/2);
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
  const rows=[18.8,22.6,26.4,30.2],zs=[-30.2,-26.9,-23.6,-14.4,-11.2],plan=[[3,2,3,2,3],[2,3,2,3,2],[3,2,3,2,3],[2,3,2,3,2]],order=["BTC","GOLD","ETH","SOL","BRAND"];let sc=0;const desks=[];
  rows.forEach((rx,ri)=>zs.forEach((dz,zi)=>{const n=plan[ri][zi];
    add("top",G.top,deskM,mat4(rx,.74,dz));add("leg",G.leg,legM,mat4(rx,.37,dz-1.1));add("leg",G.leg,legM,mat4(rx,.37,dz+1.1));
    const mx=rx+.3;let tab0=-1;const SYMTAB={BTC:1,GOLD:2,SOL:3,ETH:4,BRAND:0};for(let s=0;s<n;s++){const off=(s-(n-1)/2)*.66,yaw=-Math.PI/2+(n>1?-(s-(n-1)/2)*.28:0);const bz=dz+off,b=mat4(mx+Math.abs(off)*.1,.76,bz,0,yaw,0);
      add("foot",G.foot,alu,sub(b,0,.006,0));add("neck",G.neck,alu,sub(b,0,.17,-.04,-.12));add("body",G.body,alu,sub(b,0,.47,-.05));add("bez",G.bez,black,sub(b,0,.47,-.0415));
      const sym=order[(sc++*2+ri)%5===4&&false?0:(sc-1+ri)%5];tab0<0&&(tab0=SYMTAB[sym]||0);add("scr:"+sym,G.scr,scrM[sym],sub(b,0,.47,-.0408))}
    add("kb",G.kb,alu,mat4(rx-.15,.767,dz));add("key",G.key,keyM,mat4(rx-.15,.7745,dz,-Math.PI/2,0,0).multiply(mat4(0,0,0,0,0,Math.PI/2)));add("mouse",G.mouse,mouseM,mat4(rx-.15,.79,dz+.42));
    const cx=rx-.95,yw=(Math.random()-.5)*.4,cb=mat4(cx,0,dz,0,yw,0);add("seat",G.seat,chairM,sub(cb,0,.5,0));add("back",G.back,chairM,sub(cb,-.26,.8,0,0,0,-.12));add("stem",G.stem,legM,sub(cb,0,.28,0));add("base",G.base,legM,sub(cb,0,.04,0));add("arm",G.arm,legM,sub(cb,0,.68,.28));add("arm",G.arm,legM,sub(cb,0,.68,-.28));
    P(rx-.5,rx+.5,dz-1.2,dz+1.2);desks.push({x:rx,z:dz,cx,mx,tab:tab0});X.push({x:cx-.2,z:dz,r:1.5,label:"sit at desk",action:()=>sit({x:rx,z:dz,cx,mx,tab:tab0})})}));
  for(const [key,e] of col){const m=new T.InstancedMesh(e.geo,e.mat,e.ms.length);e.ms.forEach((M,i)=>m.setMatrixAt(i,M));m.instanceMatrix.needsUpdate=!0;m.computeBoundingSphere();m.frustumCulled=!1;e.mat.transparent=!1;e.mat.opacity=1;e.mat.depthWrite=!0;m.name="desk:"+key;scene.add(m)}

  // ---------- jupiter + 41 bank ----------
  const JW = await import("/lobby/jup-world.js");
  const { openJupSwap, closeJupSwap, openOfferbookModal, closeOfferbook, jupUrl, JUP_MARKETS, MINT_41, MINT_SOL } = JW;

  // 41 bank: a real counter on the +Z wall with a teller (the blackjack dealer model + idle animation) behind a brass-and-glass divider.
  // Offerbook cannot be iframed (XFO DENY) -- the modal links out.
  (function buildBank(){
    const bx=26.5, bz=Z1-1.55, WZ=Z1-.17;
    const SM=(c,o)=>new T.MeshStandardMaterial({color:c,...o});
    const marble=SM(0xf4eee4,{roughness:.16,metalness:.1,emissive:0x1a1814});
    const brass=SM(0xdcb85e,{roughness:.26,metalness:.9,emissive:0x2e2206});
    const dark=SM(0x12101c,{roughness:.6,metalness:.2});
    const greenShade=SM(0x1f7a4a,{roughness:.4,metalness:.3,emissive:0x0c3a22});
    const glassM=new T.MeshPhongMaterial({color:0xcfeeff,transparent:!0,opacity:.16,shininess:120,specular:0xffffff,depthWrite:!1,side:T.DoubleSide});
    const panelT=rep(tex(512,320,(x,w,h)=>{woodDraw(x,w,h,"#5b2f17","25,10,4");x.fillStyle="rgba(0,0,0,.22)";x.fillRect(46,40,w-92,h-80);x.lineWidth=7;x.strokeStyle="#2c1409";x.strokeRect(46,40,w-92,h-80);x.lineWidth=3;x.strokeStyle="#9a6236";x.strokeRect(56,50,w-112,h-100);x.strokeStyle="#d9b560";x.lineWidth=2;x.strokeRect(70,64,w-140,h-128)}),4,1);
    const woodF=SM(0xffffff,{map:panelT,roughness:.55,metalness:.05,emissive:0x2a1408,emissiveMap:panelT,emissiveIntensity:.5});
    const woodSide=SM(0x5b2f17,{roughness:.6});
    // counter body + polished marble top with brass lip
    box(6.4,1.04,1.0,[woodSide,woodSide,woodSide,woodSide,woodSide,woodF],bx,.52,bz-.05);
    box(6.7,.08,1.3,marble,bx,1.08,bz-.1);
    for(const [w,d,x,z] of [[6.74,.04,bx,bz-.75],[6.74,.04,bx,bz+.55],[.04,1.3,bx-3.35,bz-.1],[.04,1.3,bx+3.35,bz-.1]])box(w,.05,d,brass,x,1.095,z);
    box(6.0,.03,.02,brass,bx,.9,bz-.555);box(6.0,.03,.02,brass,bx,.18,bz-.555);
    box(6.46,.1,.05,brass,bx,.06,bz-.55);
    // brass foot rail
    const rail=new T.Mesh(new T.CylinderGeometry(.028,.028,6.0,12).rotateZ(Math.PI/2),brass);rail.position.set(bx,.24,bz-.82);scene.add(rail);
    for(const dx of[-2.9,-1,1,2.9]){const p=new T.Mesh(new T.CylinderGeometry(.022,.022,.24,8),brass);p.position.set(bx+dx,.12,bz-.82);scene.add(p)}
    // glass teller divider with an open service window
    const dz=bz+.12,gy0=1.16,gy1=2.42;
    const post=x=>box(.06,gy1-gy0,.08,brass,x,(gy0+gy1)/2,dz);
    for(const dx of[-3.15,-2.0,-.8,.8,2.0,3.15])post(bx+dx);
    for(const sx of[-1,1]){const cx=bx+sx*1.975;box(2.35,.045,.09,brass,cx,gy0+.03,dz);box(2.35,.05,.09,brass,cx,1.58,dz);box(2.3,gy1-gy0-.12,.02,glassM,cx,(gy0+gy1)/2+.03,dz)}
    box(6.4,.11,.12,brass,bx,gy1,dz);box(1.6,.04,.09,brass,bx,2.04,dz);box(1.55,.34,.02,glassM,bx,2.23,dz);
    box(1.3,.025,.38,brass,bx,1.14,dz-.2); // transaction tray
    const plaque=tex(512,128,(x,w,h)=>{x.fillStyle="#0b1210";x.fillRect(0,0,w,h);x.strokeStyle="#dcb85e";x.lineWidth=6;x.strokeRect(5,5,w-10,h-10);txt(x,"TELLER",w/2,h*.4,50,"#dcb85e","#0b1210");x.fillStyle="#c7f284";x.font='700 22px "Space Mono",monospace';x.textAlign="center";x.fillText("lend · borrow",w/2,h*.8)});
    plane(1.45,.31,new T.MeshBasicMaterial({map:plaque,toneMapped:!1}),bx,2.23,dz-.06,Math.PI);
    // banker lamps + bell
    for(const dx of[-2.75,2.75]){const lb=new T.Mesh(new T.CylinderGeometry(.09,.11,.04,14),brass);lb.position.set(bx+dx,1.14,bz-.35);scene.add(lb);const ln=new T.Mesh(new T.CylinderGeometry(.015,.015,.3,8),brass);ln.position.set(bx+dx,1.3,bz-.35);scene.add(ln);
      const sh=new T.Mesh(new T.SphereGeometry(.15,14,8,0,Math.PI*2,0,Math.PI/2),greenShade);sh.position.set(bx+dx,1.43,bz-.35);scene.add(sh);const gl=glowSp();gl.scale.set(1.1,1.1,1);gl.position.set(bx+dx,1.4,bz-.35);scene.add(gl)}
    const bell=new T.Mesh(new T.SphereGeometry(.07,12,8,0,Math.PI*2,0,Math.PI/2),brass);bell.position.set(bx+1.25,1.12,bz-.45);scene.add(bell);
    // back wall: walnut panelling, safe-deposit boxes either side, vault door in the middle
    const vault=tex(1024,512,(x,w,h)=>{woodDraw(x,w,h,"#3e2010","18,8,3");x.fillStyle="rgba(0,0,0,.18)";x.fillRect(0,0,w,h);
      const cell=(X0,Y0,cw,ch)=>{const g=x.createLinearGradient(X0,Y0,X0+cw,Y0+ch);g.addColorStop(0,"#e8c872");g.addColorStop(1,"#a8812d");x.fillStyle=g;x.fillRect(X0,Y0,cw-4,ch-4);x.strokeStyle="#4a3210";x.lineWidth=2;x.strokeRect(X0,Y0,cw-4,ch-4);x.fillStyle="#2a1c08";x.beginPath();x.arc(X0+cw/2-2,Y0+ch/2-2,3,0,7);x.fill()};
      for(let r=0;r<7;r++)for(let c=0;c<5;c++){cell(30+c*54,40+r*60,54,60);cell(w-30-5*54+c*54,40+r*60,54,60)}
      x.save();x.translate(w/2,h*.5);for(const [rad,col] of[[185,"#7a5a1c"],[170,"#d9b560"],[150,"#2a2f38"],[120,"#3a404c"]]){x.fillStyle=col;x.beginPath();x.arc(0,0,rad,0,7);x.fill()}
      x.strokeStyle="#d9b560";x.lineWidth=8;for(let i=0;i<4;i++){x.rotate(Math.PI/4);x.beginPath();x.moveTo(-112,0);x.lineTo(112,0);x.stroke()}x.restore();
      x.fillStyle="#d9b560";x.beginPath();x.arc(w/2,h/2,52,0,7);x.fill();txt(x,"41",w/2,h/2+2,56,"#14081f","#d9b560")});
    plane(6.9,3.4,new T.MeshStandardMaterial({map:vault,roughness:.6,metalness:.1,emissive:0x2a1a10,emissiveMap:vault,emissiveIntensity:.55}),bx,1.8,WZ+.02,Math.PI);
    box(7.0,.1,.1,brass,bx,3.52,WZ-.02);box(7.0,.1,.1,brass,bx,.1,WZ-.02);box(.1,3.5,.1,brass,bx-3.45,1.8,WZ-.02);box(.1,3.5,.1,brass,bx+3.45,1.8,WZ-.02);
    // lit sign
    const bsign=tex(1024,260,(x,w,h)=>{const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,"#0b1210");g.addColorStop(1,"#15241c");x.fillStyle=g;x.fillRect(0,0,w,h);x.strokeStyle="#c7f284";x.shadowColor="#c7f284";x.shadowBlur=18;x.lineWidth=8;x.strokeRect(16,16,w-32,h-32);x.shadowBlur=0;txt(x,"41 BANK",w/2,h*.46,104,"#c7f284","#0b1210");x.fillStyle="#9ae6d0";x.font='600 28px "Space Mono",monospace';x.textAlign="center";x.fillText("lend · borrow · jupiter offerbook",w/2,h*.84)});
    box(4.3,1.1,.07,brass,bx,3.95,WZ-.01);
    plane(4.1,1.04,new T.MeshBasicMaterial({map:bsign,toneMapped:!1}),bx,3.95,WZ-.06,Math.PI);
    const sg1=glowSp();sg1.scale.set(7,3,1);sg1.position.set(bx,3.95,WZ-.4);scene.add(sg1);
    // warm light
    const g1=glowSp();g1.scale.set(6,2,3);g1.position.set(bx,.2,bz-.3);scene.add(g1);
    const bl=new T.PointLight(0xffd7a0,1.35,10,2);bl.position.set(bx,3.1,bz+.4);scene.add(bl);
    const bl2=new T.PointLight(0xffe9c8,.8,8,2);bl2.position.set(bx,2.4,bz-1.4);scene.add(bl2);
    const bl3=new T.PointLight(0x7cffb2,.35,6,2);bl3.position.set(bx,.9,bz-1.0);scene.add(bl3);
    // collision: counter + everything behind it (teller space) so nobody walks around the back
    P(bx-3.4,bx+3.4,bz-.75,bz+.5);P(bx-5.1,bx+5.1,bz+.4,Z1+1);
    // teller: the blackjack dealer model + idle clip, in a bank-green suit with a lime bow tie
    let tMix=null,tWave=null;
    if(dealerKit){
      const t=dealerKit.skClone(dealerKit.src);t.scale.setScalar(dealerKit.DSC);t.position.set(bx,0,bz+1.0);t.rotation.y=Math.PI;scene.add(t);
      let nk=null;t.traverse(o=>{if(o.name==="Neck")nk=o;if(o.isMesh){o.frustumCulled=!1;if(o.material&&!Array.isArray(o.material)){o.material=o.material.clone();if(o.material.name==="Suit")o.material.color.set("#14302a")}}});
      t.updateMatrixWorld(!0);
      if(nk){for(const c of[...nk.children])if(c.type==="Group"&&c.children.some(k=>k.geometry&&k.geometry.type==="ConeGeometry"))nk.remove(c);
        const bow=new T.Group(),bm=new T.MeshLambertMaterial({color:0xc7f284});for(const sx of[-1,1]){const c=new T.Mesh(new T.ConeGeometry(.035,.06,4),bm);c.rotation.z=sx*Math.PI/2;c.position.x=sx*.03;bow.add(c)}bow.add(new T.Mesh(new T.SphereGeometry(.016,8,6),bm));
        const np=new T.Vector3();nk.getWorldPosition(np);bow.position.set(np.x,np.y-.02*dealerKit.DSC,np.z-.085*dealerKit.DSC);bow.rotation.y=Math.PI;bow.scale.setScalar(dealerKit.DSC);scene.add(bow);nk.attach(bow)}
      tMix=new T.AnimationMixer(t);const idle=tMix.clipAction(dealerKit.clip("Idle_Neutral")||dealerKit.dl.animations[0]);idle.play();idle.time=1.1;
      const wc=dealerKit.clip("Wave");wc&&(tWave=tMix.clipAction(wc));
      frameFns.push(dt=>{if(Math.hypot(pl.x-bx,pl.z-bz)<26)tMix.update(dt)});
    }
    function openBank(){
      enterGame("bank", new T.Vector3(bx,1.75,bz-3.3), new T.Vector3(bx,1.5,bz+.9), [48,66]);
      if(tWave){tWave.reset();tWave.setLoop(T.LoopOnce,1);tWave.clampWhenFinished=!1;tWave.timeScale=1.4;tWave.fadeIn(.1).play();setTimeout(()=>tWave.fadeOut(.25),Math.max(300,tWave.getClip().duration/1.4*1000-250))}
      hud.hidden=!0;
      openOfferbookModal({ onClose: () => leaveGame() });
    }
    leaveHooks.bank=()=>{closeOfferbook();hud.hidden=!1;pl.x=bx;pl.z=bz-2.7;pl.yaw=0;pl.pitch=.05};
    X.push({x:bx,z:bz-1.25,r:1.9,label:"41 bank",action:openBank});
    // two "41 ATM" machines beside the counter: same lazy Jupiter Plugin modal, SOL -> $41
    const atmBody=new T.MeshStandardMaterial({color:0x1c1430,roughness:.5,metalness:.35});
    const atmTrim=brass;
    const atmScr=tex(256,160,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,"#0f2a1a");g.addColorStop(1,"#061209");x.fillStyle=g;x.fillRect(0,0,w,h);
      x.strokeStyle="#c7f284";x.lineWidth=4;x.strokeRect(6,6,w-12,h-12);txt(x,"41 ATM",w/2,48,34,"#f6d36b","#061209");
      x.fillStyle="#c7f284";x.font='700 40px "Space Mono",monospace';x.textAlign="center";x.textBaseline="middle";x.fillText("swap",w/2,104);
      x.fillStyle="#9ae6d0";x.font='400 14px "Space Mono",monospace';x.fillText("SOL → $41 · jupiter",w/2,140)});
    const atmScrM=new T.MeshBasicMaterial({map:atmScr,toneMapped:!1});
    for(const ax of[bx-4.6,bx+4.6]){
      const g=new T.Group();g.position.set(ax,0,bz+.25);scene.add(g);
      box(.9,1.9,.7,atmBody,0,.95,0,g);
      box(.96,.06,.76,atmTrim,0,1.92,0,g);box(.96,.06,.76,atmTrim,0,.03,0,g);
      box(.92,.14,.5,atmBody,0,1.1,-.42,g); // keypad shelf
      box(.5,.03,.3,atmTrim,0,1.18,-.5,g);
      plane(.62,.4,atmScrM,0,1.5,-.355,Math.PI,0,g);
      box(.36,.04,.02,bas(0xc7f284),0,1.0,-.36,g); // card slot glow
      const gs=glowSp();gs.scale.set(1.4,1.1,1);gs.position.set(0,1.5,-.5);g.add(gs);
      P(ax-.5,ax+.5,bz-.15,bz+.65);
      X.push({x:ax,z:bz-.7,r:1.3,label:"41 ATM",action:()=>openJupSwap({outputMint:MINT_41,inputMint:MINT_SOL,toast:(window.__L&&window.__L.Ae)||(()=>{}),onClose:()=>{window.__gameOn=false}})});
    }

  })();

  // ---------- sit + live charts ----------
  const TABS=[["$41 live chart","C41"],["BTC","COINBASE:BTCUSD"],["GOLD","OANDA:XAUUSD"],["SOL","COINBASE:SOLUSD"],["ETH","COINBASE:ETHUSD"],["S&P","FOREXCOM:SPXUSD"],["NASDAQ","FOREXCOM:NSXUSD"]];
  const tvUrl=s=>"https://www.tradingview-widget.com/embed-widget/advanced-chart/?locale=en&_="+Date.now()+"#"+encodeURIComponent(JSON.stringify({autosize:!0,symbol:s,interval:"15",timezone:"America/New_York",theme:"dark",style:"1",hide_side_toolbar:!0,allow_symbol_change:!1,save_image:!1,calendar:!1,hide_volume:!0,support_host:"https://www.tradingview.com"}));
  let cur=null;
  function sit(d){cur=d;const wide=innerWidth>=900&&innerWidth>innerHeight;enterGame("desk",new T.Vector3(d.cx-.05,1.25,d.z),new T.Vector3(d.mx,1.0,d.z+(wide?1.2:0)),[56,78]);
    const t0=0;hud.className="ghud tv";hud.innerHTML='<div class="gt">41 trading floor <span class="tag pk">charts + jupiter</span></div><div class="tvtabs">'+TABS.map((t,i)=>'<button data-i="'+i+'" class="'+(i===t0?"sel":"")+'">'+t[0]+'</button>').join("")+'</div><div class="tvf" id="tvF"></div><div class="juprow" id="jupRow"></div><div class="gb"><button class="btn ghost" id="gLeave">stand up</button></div><div class="fine">charts here. perps open on jup.ag in a new tab. spot swaps are at the 41 ATMs. leveraged trading is risky. you can lose everything. 41 does not hold your funds. not financial advice.</div>';
    const selTab=i=>{hud.querySelectorAll(".tvtabs button").forEach(x=>x.classList.toggle("sel",+x.dataset.i===i));const h0=hud.querySelector("#tvF");if(TABS[i][1]==="C41"){h0.innerHTML="";const c=document.createElement("iframe");c.id="tvIf";c.className="c41chart";c.title="$41 live chart";c.loading="lazy";c.referrerPolicy="no-referrer";c.setAttribute("sandbox","allow-scripts allow-same-origin allow-popups");c.src="https://www.geckoterminal.com/solana/pools/DYmipLGVDvJTJvm7SgHFVMyWw7su4iqpoCJvuZJtEqhg?embed=1&info=0&swaps=0&grayscale=0&light_chart=0";h0.appendChild(c);return}const f=document.createElement("iframe");f.id="tvIf";f.title="live chart: "+TABS[i][0];f.referrerPolicy="no-referrer";f.setAttribute("sandbox","allow-scripts allow-same-origin allow-popups");f.dataset.sym=TABS[i][1];f.src=tvUrl(TABS[i][1])+"";const h=hud.querySelector("#tvF");h.innerHTML="";h.appendChild(f)};
    selTab(t0);hud.querySelector("#gLeave").onclick=leaveGame;hud.querySelectorAll(".tvtabs button").forEach(b=>b.onclick=()=>{hud.querySelectorAll(".tvtabs button").forEach(x=>x.classList.toggle("sel",x===b));selTab(+b.dataset.i)});
    const jupOrder=["BTC","SOL","ETH","GOLD"];
    const jr=hud.querySelector("#jupRow");
    if(!document.getElementById("juprowCss")){const st=document.createElement("style");st.id="juprowCss";st.textContent=".juprow{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px;align-items:center}.juprow .jl{font:600 12px/1.3 'Space Mono',monospace;color:#14081f;width:100%}.juprow a{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:9px 14px;border:2px solid #14081f;border-radius:999px;background:#14081f;color:#b6ff00;font:700 13px/1 'Space Mono',monospace;text-decoration:none;white-space:nowrap}.juprow a:active{transform:translateY(1px)}.juprow .note{font:400 11px/1.4 'Space Mono',monospace;color:#14081f;opacity:.8;width:100%;margin-top:2px}";document.head.appendChild(st)}
    jr.innerHTML='<span class="jl">trade perps on jupiter (opens jup.ag in a new tab)</span>'+jupOrder.map(k=>'<a href="'+jupUrl(JUP_MARKETS[k])+'" target="_blank" rel="noopener noreferrer">'+(k==="GOLD"?"perps home":k+" perps")+'</a>').join("")+'<div class="note">perps are high risk: leverage can liquidate you fast. not financial advice. swaps live at the 41 ATMs.</div>';
  }
  leaveHooks.desk=()=>{closeJupSwap();if(cur){pl.x=cur.cx-1.0;pl.z=cur.z;pl.yaw=-Math.PI/2;pl.pitch=.05}};
  // live data (starts when the player gets near the trading floor)
  let started=!1;async function pull(){for(const k of Object.keys(SYMS)){try{const r=await fetch("https://api.exchange.coinbase.com/products/"+SYMS[k].p+"/candles?granularity=900");if(!r.ok)continue;const j=await r.json();if(Array.isArray(j)&&j.length>10){data[k]=j.slice(0,96).reverse().map(c=>({l:c[1],h:c[2],o:c[3],c:c[4]}));drawSym(k)}}catch(e){}}drawBig();drawTape()}
  let acc=0;frameFns.push(dt=>{acc+=dt;if(acc<1)return;acc=0;if(!started&&pl.x>8&&pl.z<0&&pl.z>-36){started=!0;pull();setInterval(()=>{document.hidden||pull()},60000)}});
  window.__room={sit,desks,pull,data,drawSym,plane};
  import("/lobby/arcade.js").then(m=>m.init(C,{lam,bas,phg,box,plane,carpetT,ceilT,glowSp,glowT,logoImg,gold,warm,dress,sconce,mkInst,rep,noise})).catch(e=>console.error("arcade",e));
}
