// 41 compound: arcade floor (cabinets, roped coin plinth) + VIP lounge. procedural geometry only, no external assets. see /lobby/CREDITS.txt
import {mergeGeometries} from "/lobby/vendor/BufferGeometryUtils.js";
const PI=Math.PI;
export function init(C,K){
  const {T,L,scene,pl,X,P,tex,txt,frameFns,enterGame,leaveGame,leaveHooks,hud,toast,ke}=C;
  const {lam,bas,phg,box,plane,carpetT,ceilT,glowSp,glowT,logoImg,gold,warm,dress,sconce,mkInst,rep,noise}=K;
  const R=L.R,near=(a,b,e=.03)=>Math.abs(a-b)<e,hq=id=>hud.querySelector("#"+id);
  const pad=n=>String(n).padStart(2,"0");/*MP*/const MPon=()=>window.__mp&&window.__mp.on,MPc=(g,a,d)=>window.__mp.call(g,a,d);
  const MONO='"Space Mono", monospace';
  // ---------- remove the old toy props ----------
  const kill=[];
  scene.children.forEach(o=>{const g=o.geometry,p=g&&g.parameters,ax=Math.abs(o.position.x);
    if(o.isGroup&&near(ax,13.6)&&o.children.length>=6)kill.push(o);
    if(o.isGroup&&near(o.position.y,7.2)&&near(o.position.z,-46.4))kill.push(o);
    if(o.isMesh&&p){const t=g.type;
      if(t==="BoxGeometry"&&near(p.width,2.2)&&near(p.depth,2.2)&&near(o.position.z,-16))kill.push(o);
      if(t==="BoxGeometry"&&near(p.width,2.4)&&near(p.height,.1)&&near(o.position.z,-16))kill.push(o);
      if(t==="PlaneGeometry"&&p.width===6&&p.height===6&&near(o.position.z,-16))kill.push(o);
      if(t==="PlaneGeometry"&&p.width===24&&p.height===16)kill.push(o);
      if(t==="PlaneGeometry"&&near(p.width,4)&&near(p.height,3.5)&&near(ax,11.9))kill.push(o);
      if(t==="PlaneGeometry"&&near(p.width,8.4)&&near(p.height,5.1))kill.push(o);
      if(t==="BoxGeometry"&&near(p.width,8.8)&&near(p.height,5.5))kill.push(o);
      if(t==="BoxGeometry"&&near(p.width,1.6)&&near(p.height,1.1)&&near(ax,6.5))kill.push(o);
      if(t==="CylinderGeometry"&&near(ax,6.5)&&near(o.position.z,-51.5)&&(near(p.radiusTop,.55)||near(p.radiusTop,.1)))kill.push(o);
      if(t==="CylinderGeometry"&&near(ax,6.5)&&near(o.position.z,-51.5)&&near(p.radiusTop,.45))o.position.y=2.25}});
  scene.children.forEach(o=>{const g=o.geometry,p=g&&g.parameters;if(o.isMesh&&p&&g.type==='PlaneGeometry'&&near(p.width,3.2)&&near(p.height,4)&&near(o.position.x,-14.98)&&near(o.position.z,-28.5))kill.push(o)});
  kill.forEach(o=>scene.remove(o));
  for(let i=R.length-1;i>=0;i--){const r=R[i],w=r.x1-r.x0,d=r.z1-r.z0;
    if((near(w,1.5)&&near(d,1.6))||(near(w,2.6)&&near(d,2.6)&&near(r.z0,-17.3))||(near(w,1.8)&&near(d,1.8)&&near(r.z0,-52.4)))R.splice(i,1)}
  for(let i=X.length-1;i>=0;i--)if(["guess the 41 minute","41 flip","spot the 41","41 memory","vip tournament","tournament info","connect wallet"].includes(X[i].label))X.splice(i,1);

  // ---------- helpers ----------
  const part=(list,geo,color,m)=>{const g=geo.clone();g.applyMatrix4(m);const n=g.attributes.position.count,c=new Float32Array(n*3),col=new T.Color(color);for(let i=0;i<n;i++){c[i*3]=col.r;c[i*3+1]=col.g;c[i*3+2]=col.b}g.setAttribute("color",new T.BufferAttribute(c,3));list.push(g)};
  const M4=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1));
  const vm=(list,mat)=>{const g=mergeGeometries(list,!1);const m=new T.Mesh(g,mat);scene.add(m);return m};
  const cv=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c};
  const ctex=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
  const rr=(x,a,b,w,h,r)=>{x.beginPath();x.roundRect(a,b,w,h,r)};
  const tx=(x,s,px,py,size,fill,align="center",w=700,glow=null)=>{x.font=w+" "+size+"px "+MONO;x.textAlign=align;x.textBaseline="middle";if(glow){x.shadowColor=glow;x.shadowBlur=size*.5}x.fillStyle=fill;x.fillText(s,px,py);x.shadowBlur=0};
  const instAt=(geo,mat,mats)=>{const m=new T.InstancedMesh(geo,mat,mats.length);mats.forEach((a,i)=>m.setMatrixAt(i,a));m.instanceMatrix.needsUpdate=!0;m.computeBoundingSphere();scene.add(m);return m};
  const addMat=new T.MeshBasicMaterial({map:glowT,blending:T.AdditiveBlending,transparent:!0,depthWrite:!1,toneMapped:!1});
  const tint=(c,o)=>new T.MeshBasicMaterial({map:glowT,color:c,blending:T.AdditiveBlending,transparent:!0,depthWrite:!1,toneMapped:!1,opacity:o});
  const logoOK=()=>logoImg&&logoImg.complete&&logoImg.naturalWidth;

  // ================= PLAZA LEVEL + REAL STAIRS + FACADE =================
  const H=.6,LY=.012,RS=(LY+H)/4,TD=.5,Z0=.9,V3=(x,y,z)=>new T.Vector3(x,y,z);
  scene.children.filter(o=>o.isMesh&&!o.isInstancedMesh&&o.geometry.type==="BoxGeometry"&&o.position.z>-.1&&o.position.z<3.2&&o.position.y<1&&o.geometry.parameters.height<=.25).forEach(o=>scene.remove(o));
  scene.children.forEach(o=>{const g=o.geometry,p=g&&g.parameters;const inst=o.isInstancedMesh&&((g.type==="CylinderGeometry"&&near(p.radiusTop,.9))||(g.type==="PlaneGeometry"&&near(p.width,.22)));
    if(inst||(!o.isInstancedMesh&&(o.isMesh||o.isGroup||o.isSprite)&&(o.position.z>1.2||Math.abs(o.position.x)>33.8)))o.position.y-=H});
  const ss=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  window.__gy=(x,z)=>{if(z<=0)return 0;if(Math.abs(x)>=2.95)return -H;let s=0;for(let i=0;i<4;i++)s+=ss((Z0+i*TD+.22-z)/.44);return -H+RS*s};
  const cylB=(list,A,B,r,col)=>{const d=new T.Vector3().subVectors(B,A);part(list,new T.CylinderGeometry(r,r,d.length(),8),col,new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(V3(0,1,0),d.clone().normalize()),V3(1,1,1)))};
  {const sl=[],lamp=[],BR=0xe0b040,BR2=0xf6d36b,STN=0x3a2450,RIS=0x1c1030,SIDE=0x2f1c42,CAR=0x9a1030,GLD=0xc9a24a;
   const blocks=[{z0:-1,z1:Z0,top:LY,w:6.2},{z0:Z0,z1:Z0+TD,top:LY-RS,w:5.6},{z0:Z0+TD,z1:Z0+2*TD,top:LY-2*RS,w:5.6},{z0:Z0+2*TD,z1:Z0+3*TD,top:LY-3*RS,w:5.6}];
   blocks.forEach((b,j)=>{const d=b.z1-b.z0,zc=(b.z0+b.z1)/2,hh=b.top+H;
     part(sl,new T.BoxGeometry(b.w,hh,d),STN,M4(0,-H+hh/2,zc));
     part(sl,new T.BoxGeometry(b.w,RS,.012),RIS,M4(0,b.top-RS/2,b.z1+.006));
     part(sl,new T.BoxGeometry(b.w+.04,.03,.075),BR,M4(0,b.top+.002,b.z1-.02));
     part(sl,new T.BoxGeometry(3.4,.014,d),CAR,M4(0,b.top+.007,zc));part(sl,new T.BoxGeometry(3.4,RS,.014),CAR,M4(0,b.top-RS/2,b.z1+.019));
     for(const sx of[-1.7,1.7]){part(sl,new T.BoxGeometry(.07,.016,d),GLD,M4(sx,b.top+.008,zc));part(sl,new T.BoxGeometry(.07,RS,.016),GLD,M4(sx,b.top-RS/2,b.z1+.02))}
     const ry=b.top-RS+.028,rz=b.z1+.045;cylB(sl,V3(-1.85,ry,rz),V3(1.85,ry,rz),.011,BR2);for(const sx of[-1,1]){part(sl,new T.SphereGeometry(.022,8,6),BR2,M4(sx*1.87,ry,rz));part(sl,new T.BoxGeometry(.04,.02,.05),BR,M4(sx*1.7,ry-.012,rz))}
     for(const sx of[-1,1]){part(sl,new T.BoxGeometry(.3,hh+.08,d),SIDE,M4(sx*2.95,-H+(hh+.08)/2,zc));part(sl,new T.BoxGeometry(.34,.02,d),BR,M4(sx*2.95,b.top+.09,zc))}});
   const topA=LY-RS,rY=z=>topA+1.0-(z-1.15)*2*RS,rL=rY(Z0);
   for(const sx of[-1,1]){const x=sx*2.95;
     const pa=V3(x,rL,.1),pb=V3(x,rL,Z0),pc=V3(x,rY(2.55),2.55);cylB(sl,pa,pb,.035,BR);cylB(sl,pb,pc,.035,BR);
     part(sl,new T.CylinderGeometry(.055,.065,rL+H,10),BR,M4(x,-H+(rL+H)/2,.1));part(sl,new T.SphereGeometry(.085,12,8),BR2,M4(x,rL+.05,.1));
     const nh=rY(2.55)+H;part(sl,new T.CylinderGeometry(.055,.065,nh,10),BR,M4(x,-H+nh/2,2.55));part(sl,new T.SphereGeometry(.085,12,8),BR2,M4(x,rY(2.55)+.05,2.55));part(lamp,new T.SphereGeometry(.1,12,8),0xffe2b0,M4(x,rY(2.55)+.2,2.55));part(sl,new T.CylinderGeometry(.03,.05,.06,8),BR,M4(x,rY(2.55)+.1,2.55));
     [.3,.6].forEach(z=>cylB(sl,V3(x,LY+.09,z),V3(x,rL,z),.014,BR));
     blocks.slice(1).forEach(b=>{const zc=(b.z0+b.z1)/2;for(const dz of[-.13,.13]){const z=zc+dz;cylB(sl,V3(x,b.top+.09,z),V3(x,rY(z),z),.014,BR)}});
     const gl=glowSp();gl.scale.setScalar(2.2);gl.position.set(x,rY(2.55)+.2,2.55);scene.add(gl)}
   vm(sl,new T.MeshPhongMaterial({vertexColors:!0,shininess:70,specular:0x887755}));vm(lamp,new T.MeshBasicMaterial({vertexColors:!0,toneMapped:!1}));
   P(2.8,3.1,-1,2.65);P(-3.1,-2.8,-1,2.65);
   // foundation / base course under the facade
   const fn=[];for(const cx of[-16.05,16.05]){part(fn,new T.BoxGeometry(25.9,H,6.4),0x241536,M4(cx,-H/2,-2.85));part(fn,new T.BoxGeometry(25.9,.05,.08),BR,M4(cx,-.025,.34));part(fn,new T.BoxGeometry(25.9,.1,.04),STN,M4(cx,-H+.05,.37))}
   vm(fn,new T.MeshPhongMaterial({vertexColors:!0,shininess:60,specular:0x665544}));
   // door casing (gold)
   const dc=[];for(const sx of[-1,1])part(dc,new T.BoxGeometry(.22,6.1,1.12),BR,M4(sx*3.11,3.05,-.5));part(dc,new T.BoxGeometry(6.44,.24,1.12),BR,M4(0,6.12,-.5));
   vm(dc,new T.MeshPhongMaterial({vertexColors:!0,shininess:90,specular:0xaa9966,emissive:0x2a1c00}));
   // wallpaper + wainscot on the facade and the entry wall (same treatment as the rest)
   dress(-20,.0,-3.2,.0,12,0,1);dress(3.2,.0,20,.0,12,0,1);dress(-15,-1,-3.2,-1,8,0,-1);dress(3.2,-1,15,-1,8,0,-1);
   // "THE 41 ARCADE" sign: centered above the door on the entry wall, fully inside the wall panel
   scene.children.forEach(o=>{const p=o.geometry&&o.geometry.parameters;if(o.isMesh&&p&&o.geometry.type==="PlaneGeometry"&&near(p.width,10)&&near(p.height,2.15)){o.position.set(0,7.0,-1.12);o.scale.setScalar(.72)}})}

  // ================= ARCADE CABINETS =================
  const BANKS=[
    {id:"minute",t:["GUESS THE","41 MINUTE"],ac:"#ff3ea5",x:-14.38,z:-8,f:1},
    {id:"spot",t:["SPOT","THE 41"],ac:"#27e1ff",x:-14.38,z:-14.6,f:1},
    {id:"flip",t:["41","FLIP"],ac:"#ffe53b",x:14.38,z:-8,f:-1},
    {id:"memory",t:["41","MEMORY"],ac:"#b6ff00",x:14.38,z:-25,f:-1}];
  const NC=4,SP=.8,W=.7;
  // body: extruded side profile (cabinet depth z, height y), width along x
  const prof=new T.Shape();[[-.45,0],[.42,0],[.42,.88],[.20,.88],[.10,1.52],[.30,1.52],[.30,1.86],[-.45,1.86]].forEach((p,i)=>i?prof.lineTo(p[0],p[1]):prof.moveTo(p[0],p[1]));
  const bodyG=new T.ExtrudeGeometry(prof,{depth:W-.024,bevelEnabled:!0,bevelSize:.012,bevelThickness:.012,bevelSegments:1});
  bodyG.rotateY(-PI/2);bodyG.translate((W-.024)/2,0,0);
  const sideArt=ac=>{const t=tex(256,512,(x,w,h)=>{x.fillStyle="#130b1e";x.fillRect(0,0,w,h);const g=x.createLinearGradient(0,h,w,0);g.addColorStop(0,ac);g.addColorStop(1,"#7a2cff");x.fillStyle=g;x.beginPath();x.moveTo(0,h*.52);x.lineTo(w,h*.16);x.lineTo(w,h*.3);x.lineTo(0,h*.68);x.fill();x.globalAlpha=.55;x.beginPath();x.moveTo(0,h*.74);x.lineTo(w,h*.4);x.lineTo(w,h*.45);x.lineTo(0,h*.79);x.fill();x.globalAlpha=1;x.fillStyle="rgba(255,255,255,.55)";for(let i=0;i<26;i++){x.beginPath();x.arc(Math.random()*w,Math.random()*h,Math.random()*1.6+.4,0,7);x.fill()}x.strokeStyle="rgba(255,255,255,.25)";x.lineWidth=2;x.strokeRect(6,6,w-12,h-12);noise(x,w,h,3000,.05)});t.repeat.set(1/.92,1/1.92);t.offset.set(.47/.92,-.03/1.92);return t};
  const lacquer=phg(0x15101e,{shininess:70,specular:0x4a3d5c});
  // marquee + screens (canvas)
  const mq=(b)=>{const c=cv(512,240),x=c.getContext("2d");const draw=()=>{const g=x.createLinearGradient(0,0,0,240);g.addColorStop(0,"#1b0f2c");g.addColorStop(.5,b.ac);g.addColorStop(1,"#1b0f2c");x.fillStyle="#0c0614";x.fillRect(0,0,512,240);x.fillStyle=g;x.globalAlpha=.55;x.fillRect(10,10,492,220);x.globalAlpha=1;
      x.strokeStyle="rgba(255,255,255,.7)";x.lineWidth=3;x.strokeRect(10,10,492,220);
      const cx=logoOK()?318:256,mw=logoOK()?290:440,fit=(s,z)=>{while(z>22){x.font=z+'px "Bowlby One", Impact, sans-serif';if(x.measureText(s).width<=mw)break;z-=3}return z};txt(x,b.t[0],cx,84,fit(b.t[0],74),"#fff7e6","#14081f","Bowlby One");txt(x,b.t[1],cx,166,fit(b.t[1],74),b.ac==="#ffe53b"?"#ffe53b":"#ffffff","#14081f","Bowlby One");
      if(logoOK())x.drawImage(logoImg,36,50,140,140);
      const v=x.createLinearGradient(0,0,0,240);v.addColorStop(0,"rgba(0,0,0,.35)");v.addColorStop(.3,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(0,0,0,.4)");x.fillStyle=v;x.fillRect(0,0,512,240);t.needsUpdate=!0};const t=ctex(c);draw();logoImg&&logoImg.addEventListener("load",draw);document.fonts&&document.fonts.ready.then(draw);return t};
  const SW=320,SH=280;
  const crt=(x,w,h,fn)=>{x.fillStyle="#04050b";x.fillRect(0,0,w,h);x.save();rr(x,8,8,w-16,h-16,16);x.clip();const bg=x.createLinearGradient(0,0,0,h);bg.addColorStop(0,"#0b1020");bg.addColorStop(1,"#14081f");x.fillStyle=bg;x.fillRect(0,0,w,h);fn();x.restore();
    x.fillStyle="rgba(0,0,0,.2)";for(let y=10;y<h;y+=3)x.fillRect(0,y,w,1);const g=x.createRadialGradient(w/2,h/2,h*.28,w/2,h/2,h*.78);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(0,0,0,.6)");x.fillStyle=g;x.fillRect(0,0,w,h);const g2=x.createLinearGradient(0,0,w,h);g2.addColorStop(0,"rgba(255,255,255,.11)");g2.addColorStop(.4,"rgba(255,255,255,0)");x.fillStyle=g2;x.fillRect(0,0,w,h)};
  // ----- game screens: S = live state or null (attract) -----
  const DR={
    minute:(x,t,S,b)=>{const sec=S?S.s:Math.floor(t*19)%60,hr=S?S.h:4,hit=S&&S.fin&&S.d===0;
      tx(x,"GUESS THE 41 MINUTE",SW/2,32,15,b.ac);x.fillStyle="#070b14";rr(x,26,56,SW-52,112,12);x.fill();x.strokeStyle="#2a3550";x.lineWidth=2;x.stroke();
      tx(x,hr+":"+pad(sec),SW/2,114,78,hit?"#ff3ea5":"#b6ff00","center",700,hit?"#ff3ea5":"#b6ff00");
      tx(x,"TARGET  :41",SW/2,198,26,"#fff7e6","center",700);
      const msg=S?S.msg:(Math.floor(t*1.6)%2?"PRESS START":"FREE PLAY");tx(x,msg,SW/2,242,S?15:17,S&&S.fin?"#ffe53b":b.ac)},
    flip:(x,t,S,b)=>{const ph=S?S.ph:t*2.6,face=S?S.face:(Math.floor(t*.7)%2?"4":"1");tx(x,"41 FLIP",SW/2,32,17,b.ac);
      const sx=Math.cos(ph),cy=138,rad=74;x.save();x.translate(SW/2,cy);x.scale(Math.max(.07,Math.abs(sx)),1);const g=x.createRadialGradient(-20,-24,6,0,0,rad);g.addColorStop(0,"#fff0b0");g.addColorStop(.6,"#e8b830");g.addColorStop(1,"#9a6c10");x.fillStyle=g;x.beginPath();x.arc(0,0,rad,0,7);x.fill();x.lineWidth=7;x.strokeStyle="#7a5a07";x.stroke();x.lineWidth=2;x.strokeStyle="rgba(255,240,170,.8)";x.beginPath();x.arc(0,0,rad-10,0,7);x.stroke();
      const spin=S&&S.spin;x.font='700 '+(spin?80:96)+'px "Bowlby One", Impact, sans-serif';x.textAlign="center";x.textBaseline="middle";x.fillStyle="#5c3a00";x.fillText(spin?"?":face,0,6);x.restore();
      tx(x,S?S.msg:(Math.floor(t*1.6)%2?"CALL IT":"FREE PLAY"),SW/2,246,S?15:17,S&&S.fin?"#ffe53b":b.ac)},
    spot:(x,t,S,b)=>{tx(x,"SPOT THE 41",SW/2,26,15,b.ac);const bar=S?S.bar:(t*.35)%1;x.fillStyle="#0a1222";rr(x,56,40,208,8,4);x.fill();x.fillStyle=bar>.3?"#b6ff00":"#ff3ea5";rr(x,56,40,Math.max(2,208*(S?bar:1-bar)),8,4);x.fill();
      const cs=32,gp=3,x0=(SW-(6*cs+5*gp))/2,y0=58;for(let i=0;i<36;i++){const cx=x0+(i%6)*(cs+gp),cy=y0+Math.floor(i/6)*(cs+gp);let st=S&&S.st[i],lab=S?S.cells[i]:(i===(Math.floor(t*.8)*7)%36?"41":["14","47","11","44","71","40","42","74","17","4l","1"][(i*7+Math.floor(t*1.3))%11]);
        x.fillStyle=st==="ok"?"#b6ff00":st==="no"?"#ff3ea5":(!S&&lab==="41"?"#1f3a14":"#0e1830");rr(x,cx,cy,cs,cs,5);x.fill();x.strokeStyle=st==="ok"?"#e6ffa0":"#24365e";x.lineWidth=1.5;x.stroke();tx(x,lab,cx+cs/2,cy+cs/2+1,14,st?"#14081f":(!S&&lab==="41"?"#b6ff00":"#c8d6ff"))}
      if(S&&S.msg)tx(x,S.msg,SW/2,262,13,"#ffe53b")},
    memory:(x,t,S,b)=>{tx(x,"41 MEMORY",SW/2,26,17,b.ac);const cw=62,ch=66,gp=8,x0=(SW-(4*cw+3*gp))/2,y0=46;
      for(let i=0;i<12;i++){const cx=x0+(i%4)*(cw+gp),cy=y0+Math.floor(i/4)*(ch+gp);const up=S?(S.up[i]||S.ok[i]):((Math.floor(t*.9)+i*5)%7===0);const sym=S?S.sym[i]:["41","4","1","😎","🪙","💎"][i%6];
        if(up){x.fillStyle="#fbf3e0";rr(x,cx,cy,cw,ch,8);x.fill();x.lineWidth=S&&S.ok[i]?4:2;x.strokeStyle=S&&S.ok[i]?"#b6ff00":"#c9a24a";x.stroke();if(sym==="41"||sym==="4"||sym==="1")tx(x,sym,cx+cw/2,cy+ch/2+2,sym==="41"?30:36,"#7a2cff");else{x.font="34px sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillStyle="#000";x.fillText(sym,cx+cw/2,cy+ch/2+2)}}
        else{const g=x.createLinearGradient(cx,cy,cx+cw,cy+ch);g.addColorStop(0,"#5b1fb8");g.addColorStop(1,"#2a0f55");x.fillStyle=g;rr(x,cx,cy,cw,ch,8);x.fill();x.strokeStyle="rgba(246,211,107,.6)";x.lineWidth=2;x.stroke();tx(x,"41",cx+cw/2,cy+ch/2,22,"rgba(246,211,107,.8)")}}
      tx(x,S?S.msg:(Math.floor(t*1.6)%2?"PRESS START":"FREE PLAY"),SW/2,266,S?14:16,S&&S.fin?"#ffe53b":b.ac)}};
  // shared hardware: control panel, joystick + buttons, coin door
  const panelM=M4(0,.93,.36,.2,0,0),panelG=new T.BoxGeometry(.66,.05,.32);panelG.applyMatrix4(panelM);
  const panelTop=tex(256,128,(x,w,h)=>{x.fillStyle="#0b0911";x.fillRect(0,0,w,h);x.strokeStyle="rgba(246,211,107,.55)";x.lineWidth=3;x.strokeRect(6,6,w-12,h-12);x.strokeStyle="rgba(255,255,255,.08)";x.lineWidth=1;for(let i=0;i<9;i++){x.beginPath();x.moveTo(0,i*16);x.lineTo(w,i*16);x.stroke()}x.fillStyle="rgba(246,211,107,.85)";x.font='700 13px "Space Mono", monospace';x.textAlign="center";x.fillText("1P",36,108);x.fillText("FREE PLAY",190,22);noise(x,w,h,900,.08)});
  const panelMats=[lacquer,lacquer,new T.MeshPhongMaterial({map:panelTop,shininess:60,specular:0x555555}),lacquer,lacquer,lacquer];
  const hw=[],pm=(x,y,z,rx=0)=>panelM.clone().multiply(M4(x,y,z,rx));
  part(hw,new T.CylinderGeometry(.045,.05,.012,16),0x2a2a30,pm(-.19,.031,.02));part(hw,new T.CylinderGeometry(.009,.009,.1,8),0xb8b8c0,pm(-.19,.085,.02));part(hw,new T.SphereGeometry(.027,14,10),0xe0102e,pm(-.19,.145,.02));
  [[.0,-.045,"#ff3ea5"],[.075,-.045,"#b6ff00"],[.15,-.045,"#ffe53b"],[.225,-.045,"#27e1ff"],[.04,.045,"#ffffff"],[.115,.045,"#7a2cff"],[.19,.045,"#ff3ea5"]].forEach(b=>{part(hw,new T.CylinderGeometry(.033,.033,.008,14),0x0a0a0c,pm(b[0],.03,b[1]));part(hw,new T.CylinderGeometry(.024,.026,.018,14),b[2],pm(b[0],.04,b[1]))});
  [-.04,.04].forEach(sx=>part(hw,new T.CylinderGeometry(.014,.014,.01,10),0xe8e8f0,pm(sx,.03,-.115)));
  // cheeks + kick plate
  [-.335,.335].forEach(sx=>part(hw,new T.BoxGeometry(.02,.1,.34),0x15101e,panelM.clone().multiply(M4(sx,.03,0))));
  const hwMesh=new T.MeshPhongMaterial({vertexColors:!0,shininess:80,specular:0x777777});
  const doorTex=tex(128,176,(x,w,h)=>{const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,"#43424c");g.addColorStop(1,"#1c1b22");x.fillStyle=g;x.fillRect(0,0,w,h);x.strokeStyle="#6b6a78";x.lineWidth=3;x.strokeRect(3,3,w-6,h-6);for(const sx of[34,94]){x.fillStyle="#0a0a0d";rr(x,sx-17,22,34,52,6);x.fill();x.fillStyle="#ffb23a";x.shadowColor="#ffb23a";x.shadowBlur=10;rr(x,sx-3,32,6,32,3);x.fill();x.shadowBlur=0}x.fillStyle="#b0aeb8";for(const [a,b] of[[10,10],[118,10],[10,166],[118,166]]){x.beginPath();x.arc(a,b,3,0,7);x.fill()}x.fillStyle="#ffe08a";x.font='700 16px "Space Mono", monospace';x.textAlign="center";x.fillText("FREE PLAY",64,104);x.font='700 10px "Space Mono", monospace';x.fillStyle="#cbbcd8";x.fillText("POINTS ONLY",64,122);x.fillStyle="#1a1a20";rr(x,40,134,48,26,5);x.fill()});
  const doorG=new T.PlaneGeometry(.24,.33);doorG.translate(0,.4,.4345);
  // instances
  const allCabs=[],cabs=[];
  BANKS.forEach(b=>{b.cabs=[];for(let i=0;i<NC;i++){const dz=(i-(NC-1)/2)*SP,z=b.z+dz,m=new T.Matrix4().compose(new T.Vector3(b.x,0,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),b.f>0?PI/2:-PI/2),new T.Vector3(1,1,1));const c={b,x:b.x,z,m,f:b.f,i};b.cabs.push(c);allCabs.push(c);cabs.push(c)}});
  const scrG=new T.PlaneGeometry(.62,.54),ang=-.1546,nrm=new T.Vector3(0,Math.sin(.1546),Math.cos(.1546)),sPos=new T.Vector3(0,1.25,.20-.0578);
  const scrM4=o=>new T.Matrix4().compose(sPos.clone().addScaledVector(nrm,o),new T.Quaternion().setFromEuler(new T.Euler(ang,0,0)),new T.Vector3(1,1,1));
  scrG.applyMatrix4(scrM4(.022));
  const mqG=new T.PlaneGeometry(.64,.3);mqG.translate(0,1.69,.315);
  BANKS.forEach(b=>{const ms=b.cabs.map(c=>c.m);
    b.sideT=sideArt(b.ac);const sm=new T.MeshLambertMaterial({map:b.sideT,emissive:0xffffff,emissiveMap:b.sideT,emissiveIntensity:.42});
    instAt(bodyG,[sm,lacquer],ms);
    // t-molding + side accent strips
    const tr=[];for(const sx of[-.346,.346]){part(tr,new T.BoxGeometry(.014,.88,.014),b.ac,M4(sx,.44,.425));part(tr,new T.BoxGeometry(.014,.34,.014),b.ac,M4(sx,1.69,.305));part(tr,new T.BoxGeometry(.014,.014,.75),b.ac,M4(sx,1.865,-.075));part(tr,new T.BoxGeometry(.014,.014,.87),b.ac,M4(sx,.007,-.015))}
    part(tr,new T.BoxGeometry(.64,.012,.012),b.ac,M4(0,1.515,.305));
    instAt(mergeGeometries(tr,!1),new T.MeshBasicMaterial({vertexColors:!0,toneMapped:!1}),ms);
    b.mqT=mq(b);instAt(mqG,new T.MeshBasicMaterial({map:b.mqT,toneMapped:!1}),ms);
    // attract screen
    b.aC=cv(SW,SH);b.aX=b.aC.getContext("2d");b.aT=ctex(b.aC);b.aT.anisotropy=8;
    instAt(scrG,new T.MeshBasicMaterial({map:b.aT,toneMapped:!1}),ms);
    // wall wash + floor pool
    const zc=b.z,wx=b.x-b.f*.0;
    const wash=new T.Mesh(new T.PlaneGeometry(NC*SP+1.6,1.8),tint(new T.Color(b.ac),.34));wash.position.set(b.f>0?-14.93:14.93,1.9,zc);wash.rotation.y=b.f>0?PI/2:-PI/2;scene.add(wash);
    const pool=new T.Mesh(new T.PlaneGeometry(3.2,NC*SP+2.2),tint(new T.Color(b.ac),.3));pool.rotation.x=-PI/2;pool.position.set(b.x+b.f*1.2,.04,zc);scene.add(pool);
    // collision
    P(b.x-.56,b.x+.56,b.z-NC*SP/2-.02,b.z+NC*SP/2+.02);
  });
  instAt(mergeGeometries(hw,!1),hwMesh,allCabs.map(c=>c.m));
  instAt(doorG,new T.MeshBasicMaterial({map:doorTex,toneMapped:!1}),allCabs.map(c=>c.m));
  instAt(panelG,panelMats,allCabs.map(c=>c.m));
  // live overlay screen (one mesh, moves to the cab being played)
  const liveG=new T.PlaneGeometry(.62,.54);liveG.applyMatrix4(scrM4(.026));
  const liveC=cv(SW,SH),liveX=liveC.getContext("2d"),liveT=ctex(liveC);liveT.anisotropy=8;
  const liveM=new T.Mesh(liveG,new T.MeshBasicMaterial({map:liveT,toneMapped:!1}));liveM.visible=!1;scene.add(liveM);
  const drawAttract=t=>BANKS.forEach(b=>{crt(b.aX,SW,SH,()=>DR[b.id](b.aX,t,null,b));b.aT.needsUpdate=!0});

  // ================= GAMES =================
  let active=null,liveS=null,tNow=0;
  const keyH={};
  function openCab(b,c){if(active||window.__gameOn)return;const pt=innerWidth<innerHeight,w=v=>v.applyMatrix4(c.m);
    active={b,c};liveM.matrixAutoUpdate=!1;liveM.matrix.copy(c.m);liveM.matrixWorldNeedsUpdate=!0;liveM.visible=!0;
    enterGame("arc",w(new T.Vector3(0,pt?1.52:1.42,pt?1.3:1.12)),w(new T.Vector3(0,pt?.96:1.2,.15)),[44,66]);
    hud.className="ghud dk";G[b.id].open(b)}
  leaveHooks.arc=()=>{if(active){G[active.b.id].stop&&G[active.b.id].stop()}active=null;liveS=null;liveM.visible=!1};
  const fine='<div class="fine">points only. no real money, no bets, no wallet.</div>';
  const head=(t)=>'<div class="gt">'+t+' <span class="tag pk">points only</span></div>';
  const setRes=s=>{const e=hq("aR");e&&(e.textContent=s)};
  const G={
    minute:{open(b){const S=liveS={s:0,h:4,run:!1,fin:!1,d:0,msg:"PRESS START"};
      hud.innerHTML=head("guess the 41 minute")+'<div class="gr" id="aR">stop the clock on :41. exactly 41 = +41 pts. close counts a little.</div><div class="gb"><button class="btn" id="aGo">start</button><button class="btn ghost" id="gLeave">leave</button></div><div class="fine">space works too. points only. no real money, no wallet.</div>';
      hq("gLeave").onclick=leaveGame;const go=hq("aGo");let iv=null;
      const tickF=()=>{S.s=(S.s+1)%60;S.s===0&&(S.h=S.h%12+1)};
      let mT0=0,mS0=null,mB=!1;const fin=(d,p)=>{S.d=d;S.msg=d===0?"EXACTLY 41!  +41":p?"+"+p+"  OFF BY "+d:"OFF BY "+d;setRes(d===0?"+41. exactly 41. nobody knows how. 😎":p?"+"+p+". off by "+d+". close.":"off by "+d+". that's the point.");p&&(ke(p),p>=10&&toast("+"+p+" pts. points only. 😎"))};
      go.onclick=async()=>{go.blur();if(MPon()){if(mB)return;mB=!0;
        if(!S.run){S.run=!0;S.fin=!1;S.msg="SPINNING…";go.textContent="stop";setRes("spinning…");mT0=performance.now();mS0=null;clearInterval(iv);iv=setInterval(()=>{if(mS0===null)tickF();else S.s=(mS0+Math.floor((performance.now()-mT0)/55))%60},20);
          try{mS0=(await MPc("minute","start")).s0}catch(e){clearInterval(iv);S.run=!1;S.msg="OFFLINE";go.textContent="start";setRes("connection lost. try again.")}mB=!1;return}
        clearInterval(iv);S.run=!1;S.fin=!0;go.textContent="again";let r;try{r=await MPc("minute","stop")}catch(e){mB=!1;S.msg="OFFLINE";setRes("connection lost. try again.");return}mB=!1;if(r.s>=0)S.s=r.s;fin(r.d,r.win);return}
        if(!S.run){S.run=!0;S.fin=!1;S.s=Math.floor(Math.random()*60);S.msg="SPINNING…";go.textContent="stop";setRes("spinning…");iv=setInterval(tickF,55);return}
        clearInterval(iv);S.run=!1;S.fin=!0;go.textContent="again";const d=Math.min(Math.abs(S.s-41),60-Math.abs(S.s-41)),p=d===0?41:d===1?10:d===2?4:0;S.d=d;
        S.msg=d===0?"EXACTLY 41!  +41":p?"+"+p+"  OFF BY "+d:"OFF BY "+d;setRes(d===0?"+41. exactly 41. nobody knows how. 😎":p?"+"+p+". off by "+d+". close.":"off by "+d+". that's the point.");p&&(ke(p),p>=10&&toast("+"+p+" pts. points only. 😎"))};
      keyH.minute=e=>{if(e.code==="Space"){e.preventDefault();go.click()}};G.minute.stop=()=>{clearInterval(iv);keyH.minute=null}}},
    flip:{open(b){const S=liveS={ph:0,face:"4",spin:!1,fin:!1,msg:"CALL IT",streak:0};let busy=!1;
      hud.innerHTML=head("41 flip")+'<div class="gr" id="aR">a coin with a 4 on one side and a 1 on the other. call it. right = +41 pts.</div><div class="gb"><button class="btn" id="aC4">call 4</button><button class="btn alt" id="aC1">call 1</button><button class="btn ghost" id="gLeave">leave</button></div>'+fine;
      hq("gLeave").onclick=leaveGame;
      const call=async c=>{if(busy)return;busy=!0;let res=Math.random()<.5?"4":"1";if(MPon()){try{res=(await MPc("flip","call",{c})).res}catch(e){busy=!1;setRes("connection lost. try again.");return}}S.spin=!0;S.fin=!1;S.msg="FLIPPING…";const t0=performance.now();G.flip.anim=()=>{S.ph=(performance.now()-t0)/1000*14};
        setTimeout(()=>{G.flip.anim=null;S.ph=0;S.spin=!1;S.face=res;S.fin=!0;busy=!1;if(res===c){S.streak++;ke(41);S.msg="IT'S "+res+"!  +41";setRes("it's "+res+". +41. streak: "+S.streak)}else{S.streak=0;S.msg="IT'S "+res+".  NOTHING";setRes("it's "+res+". nothing. streak: 0")}},1000)};
      hq("aC4").onclick=()=>call("4");hq("aC1").onclick=()=>call("1");G.flip.stop=()=>{G.flip.anim=null}}},
    spot:{open(b){const S=liveS={cells:[],st:[],bar:1,msg:""};let live=!1,t0=0,raf=0;const DUR=8000,DEC=["14","47","11","44","71","40","42","74","17","4l","1"];
      hud.innerHTML=head("spot the 41")+'<div class="gr" id="aR">one 41 is hiding. find it before the bar runs out. faster = more pts.</div><div class="agrid" id="aG"></div><div class="gb"><button class="btn" id="aGo">new round</button><button class="btn ghost" id="gLeave">leave</button></div>'+fine;
      hq("gLeave").onclick=leaveGame;
      let sB=!1,sP=!1;const round=async()=>{cancelAnimationFrame(raf);let cells=null;if(MPon()){if(sB)return;sB=!0;try{cells=(await MPc("spot","start")).cells}catch(e){sB=!1;setRes("connection lost. try again.");return}sB=!1}const gd=hq("aG");gd.innerHTML="";live=!0;S.msg="";S.st=[];const w=cells?cells.indexOf("41"):Math.floor(Math.random()*36);S.cells=[];setRes("find the 41.");
        for(let i=0;i<36;i++){const lab=cells?cells[i]:i===w?"41":DEC[Math.floor(Math.random()*DEC.length)];S.cells.push(lab);const bt=document.createElement("button");bt.textContent=lab;bt.setAttribute("aria-label",lab);bt.onclick=async()=>{if(!live)return;if(cells){if(sP)return;sP=!0;let r;try{r=await MPc("spot","pick",{i})}catch(e){sP=!1;return}sP=!1;if(!live)return;
          if(r.ok){live=!1;bt.classList.add("ok");S.st[i]="ok";ke(r.win);S.msg="FOUND IT  +"+r.win;setRes("found it. +"+r.win+".");cancelAnimationFrame(raf)}else if(r.timeout){live=!1}else{bt.classList.add("no");S.st[i]="no"}return}
          if(i===w){live=!1;bt.classList.add("ok");S.st[i]="ok";const f=Math.max(0,1-(performance.now()-t0)/DUR),n=Math.max(4,Math.round(41*f));ke(n);S.msg="FOUND IT  +"+n;setRes("found it. +"+n+".");cancelAnimationFrame(raf)}else{bt.classList.add("no");S.st[i]="no"}};gd.appendChild(bt)}
        t0=performance.now();const f=()=>{const k=1-(performance.now()-t0)/DUR;S.bar=Math.max(0,k);if(k<=0){live=!1;S.st[w]="ok";hq("aG").children[w].classList.add("ok");S.msg="TIME. IT GOT AWAY";setRes("time. the 41 got away. nobody knows where.");return}raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)};
      hq("aGo").onclick=round;round();G.spot.stop=()=>cancelAnimationFrame(raf)}},
    memory:{open(b){const SYM=["41","4","1","😎","🪙","💎"],S=liveS={sym:[],up:[],ok:[],msg:"FIND THE PAIRS",fin:!1};let first=-1,lock=!1,moves=0,done=0,tm=0;
      hud.innerHTML=head("41 memory")+'<div class="gr" id="aR">flip two cards. find all 6 pairs. fewer tries = more pts (max +41).</div><div class="amem" id="aG"></div><div class="gb"><button class="btn" id="aGo">new game</button><button class="btn ghost" id="gLeave">leave</button></div>'+fine;
      hq("gLeave").onclick=leaveGame;
      let mm=!1;const deal=async()=>{clearTimeout(tm);mm=!1;if(MPon()){try{await MPc("memory","start");mm=!0}catch(e){setRes("connection lost. try again.");return}}const a=[...SYM,...SYM];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}S.sym=mm?Array(12).fill("41"):a;S.up=[];S.ok=[];S.fin=!1;S.msg="FIND THE PAIRS";first=-1;lock=!1;moves=0;done=0;setRes("flip two cards. find all 6 pairs.");const gd=hq("aG");gd.innerHTML="";
        a.forEach((s,i)=>{const bt=document.createElement("button");bt.textContent="41";bt.setAttribute("aria-label","card "+(i+1));bt.onclick=async()=>{if(lock||S.up[i]||S.ok[i])return;if(mm){lock=!0;let r;try{r=await MPc("memory","flip",{i})}catch(e){lock=!1;return}lock=!1;const s=SYM[r.s];S.sym[i]=s;S.up[i]=!0;bt.textContent=s;bt.classList.add("up");if(r.o===void 0){first=i;return}
            moves=r.mv;const a0=r.o;first=-1;if(r.m){S.ok[a0]=S.ok[i]=!0;S.up[a0]=S.up[i]=!1;gd.children[a0].classList.add("ok");bt.classList.add("ok");done++;if(r.done){const p=r.win;ke(p);S.fin=!0;S.msg="CLEARED IN "+moves+"  +"+p;setRes("cleared in "+moves+" tries. +"+p+".")}}
            else{lock=!0;tm=setTimeout(()=>{S.up[a0]=S.up[i]=!1;gd.children[a0].textContent="41";gd.children[a0].classList.remove("up");bt.textContent="41";bt.classList.remove("up");lock=!1},750)}return}
          S.up[i]=!0;bt.textContent=s;bt.classList.add("up");if(first<0){first=i;return}
          moves++;const a0=first;first=-1;if(S.sym[a0]===s){S.ok[a0]=S.ok[i]=!0;S.up[a0]=S.up[i]=!1;gd.children[a0].classList.add("ok");bt.classList.add("ok");done++;if(done===6){const p=Math.max(4,41-(moves-6)*6);ke(p);S.fin=!0;S.msg="CLEARED IN "+moves+"  +"+p;setRes("cleared in "+moves+" tries. +"+p+".")}}
          else{lock=!0;tm=setTimeout(()=>{S.up[a0]=S.up[i]=!1;gd.children[a0].textContent="41";gd.children[a0].classList.remove("up");bt.textContent="41";bt.classList.remove("up");lock=!1},750)}};gd.appendChild(bt)})};
      hq("aGo").onclick=deal;deal();G.memory.stop=()=>clearTimeout(tm)}}};
  addEventListener("keydown",e=>{if(active&&keyH[active.b.id])keyH[active.b.id](e)});
  BANKS.forEach(b=>b.cabs.forEach(c=>X.push({x:b.x+b.f*1.15,z:c.z,r:.95,label:({minute:"guess the 41 minute",flip:"41 flip",spot:"spot the 41",memory:"41 memory"})[b.id],action:()=>openCab(b,c)})));
  let acc=0,la=0;frameFns.push((dt,t)=>{tNow=t;acc+=dt;la+=dt;
    if(active){if(G.flip.anim)G.flip.anim();if(la>.04){la=0;crt(liveX,SW,SH,()=>DR[active.b.id](liveX,t,liveS,active.b));liveT.needsUpdate=!0}}
    if(acc>.12){acc=0;if(pl.z>-38&&pl.z<1&&Math.abs(pl.x)<16.5)drawAttract(t)}});
  drawAttract(0);

  // ================= center plinth + roped ring =================
  const PZ=-8;scene.children.forEach(o=>{const g=o.geometry,p=g&&g.parameters;if(o.isMesh&&p&&g.type==='CylinderGeometry'&&near(p.radiusTop,1.3)&&near(p.height,.28))o.position.z=PZ});
  {const gr=new T.Group();gr.position.set(0,0,PZ);scene.add(gr);
   const mar=tex(256,256,(x,w,h)=>{x.fillStyle="#18101f";x.fillRect(0,0,w,h);for(let i=0;i<16;i++){x.strokeStyle="rgba(255,255,255,"+(.05+Math.random()*.1)+")";x.lineWidth=.8+Math.random()*1.6;x.beginPath();let px=Math.random()*w,py=0;x.moveTo(px,py);for(let k=0;k<7;k++){px+=(Math.random()-.5)*60;py+=h/7;x.lineTo(px,py)}x.stroke()}noise(x,w,h,2500,.07)});
   const mM=new T.MeshPhongMaterial({map:mar,shininess:90,specular:0x8a8aa0}),gM=phg(0xe0b040,{emissive:0x2a1c00,shininess:90});
   const cy=(r1,r2,h,y,m)=>{const o=new T.Mesh(new T.CylinderGeometry(r1,r2,h,48),m);o.position.y=y;gr.add(o);return o};
   cy(1.6,1.7,.14,.07,mM);cy(1.36,1.46,.32,.3,mM);cy(1.2,1.3,.36,.64,mM);cy(1.05,1.18,.1,.87,gM);cy(.98,.98,.06,.95,mM);
   [[1.46,.47],[1.3,.8]].forEach(a=>{const tr=new T.Mesh(new T.TorusGeometry(a[0],.025,8,64),gM);tr.rotation.x=PI/2;tr.position.y=a[1]-.28;gr.add(tr)});
   // logo plaque on the front of the plinth
   const pq=tex(256,64,(x,w,h)=>{x.fillStyle="#2a1c06";x.fillRect(0,0,w,h);x.strokeStyle="#e0b040";x.lineWidth=3;x.strokeRect(3,3,w-6,h-6);tx(x,"WHY 41? NOBODY KNOWS.",w/2,h/2+1,17,"#f6d36b")});
   const pqm=new T.Mesh(new T.PlaneGeometry(.9,.22),new T.MeshBasicMaterial({map:pq,toneMapped:!1}));pqm.position.set(0,.64,1.31);gr.add(pqm);
   // brass inlay ring in the carpet
   [[2.62,2.7],[3.0,3.04]].forEach(a=>{const r=new T.Mesh(new T.RingGeometry(a[0],a[1],72),new T.MeshBasicMaterial({color:0xe0b040,toneMapped:!1}));r.rotation.x=-PI/2;r.position.set(0,.036,PZ);scene.add(r)});
   // beam from a ceiling can light
   const bt=tex(8,128,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,"rgba(255,226,170,.0)");g.addColorStop(.12,"rgba(255,226,170,.55)");g.addColorStop(1,"rgba(255,226,170,.06)");x.fillStyle=g;x.fillRect(0,0,w,h)});
   const beam=new T.Mesh(new T.CylinderGeometry(.4,1.7,7.2,32,1,!0),new T.MeshBasicMaterial({map:bt,blending:T.AdditiveBlending,transparent:!0,depthWrite:!1,side:T.DoubleSide,toneMapped:!1,opacity:.5}));beam.position.set(0,4.4,PZ);scene.add(beam);
   const can=new T.Mesh(new T.CylinderGeometry(.34,.34,.18,20),phg(0x2a2a2e));can.position.set(0,7.9,PZ);scene.add(can);
   // stanchions
   const gl=[],rl=[],NP=10,RR=2.4,pts=[];for(let i=0;i<NP;i++){const a=i/NP*PI*2+PI/NP,px=Math.cos(a)*RR,pz=Math.sin(a)*RR;pts.push(new T.Vector3(px,0,pz));
     part(gl,new T.CylinderGeometry(.2,.22,.04,18),0xe0b040,M4(px,.02,pz));part(gl,new T.CylinderGeometry(.022,.022,.9,10),0xe0b040,M4(px,.47,pz));part(gl,new T.SphereGeometry(.048,12,8),0xf6d36b,M4(px,.95,pz));part(gl,new T.CylinderGeometry(.05,.03,.04,10),0xe0b040,M4(px,.88,pz))}
   for(let i=0;i<NP;i++){const a=pts[i],b=pts[(i+1)%NP];const m=a.clone().add(b).multiplyScalar(.5);m.y=.62;const A=a.clone();A.y=.86;const B=b.clone();B.y=.86;part(rl,new T.TubeGeometry(new T.QuadraticBezierCurve3(A,m,B),14,.028,8),0x8a0f2a,new T.Matrix4())}
   const sm=new T.Mesh(mergeGeometries([...gl,...rl],!1),new T.MeshPhongMaterial({vertexColors:!0,shininess:70,specular:0x887766}));sm.position.set(0,0,PZ);scene.add(sm);
   P(-2.55,2.55,PZ-2.55,PZ+2.55)}

  // ================= blackjack pit carpet + plants =================
  {const cP=carpetT("#2d3d3a","#c9a24a","#27e1ff");plane(21,17.5,new T.MeshBasicMaterial({map:cP,color:0xdcdcdc}),0,.02,-28.6,0,-PI/2,scene,8.75,7.3);
   const pb=[];[[0,-19.8,21.2,.14],[0,-37.4,21.2,.14]].forEach(b=>part(pb,new T.BoxGeometry(b[2],.03,b[3]),0xd9b24a,M4(b[0],.035,b[1])));[-10.6,10.6].forEach(x=>part(pb,new T.BoxGeometry(.14,.03,17.7),0xd9b24a,M4(x,.035,-28.6)));
   vm(pb,new T.MeshBasicMaterial({vertexColors:!0,toneMapped:!1}));
   const pl3=[[7.5,-35],[10.4,-35],[-12.2,-20.5],[12.2,-20.5],[-12.2,-3.4],[12.2,-3.4]],list=[];const lf=new T.ConeGeometry(.1,1.1,5).translate(0,.55,0);
   pl3.forEach(([x,z])=>{part(list,new T.CylinderGeometry(.36,.26,.6,14),0x2a1a3a,M4(x,.3,z));for(let j=0;j<18;j++){const yaw=j/18*PI*2,tilt=.25+Math.random()*.75,s=.8+Math.random()*.8,m=M4(x,.6,z,tilt*Math.cos(yaw),0,tilt*Math.sin(yaw));m.scale(new T.Vector3(1,s*1.3,1));part(list,lf,j%3?0x2f8a3a:0x3da64a,m)}P(x-.4,x+.4,z-.4,z+.4)});
   vm(list,new T.MeshLambertMaterial({vertexColors:!0}))}
  // ================= framed posters =================
  {const fl=[];[[-14.94,-16,1],[14.94,-9.5,-1],[14.94,-28.5,-1]].forEach(p=>{const x=p[0],z=p[1];part(fl,new T.BoxGeometry(.08,.12,3.5),0xc9a24a,M4(x,6.06,z));part(fl,new T.BoxGeometry(.08,.12,3.5),0xc9a24a,M4(x,1.94,z));part(fl,new T.BoxGeometry(.08,4.1,.12),0xc9a24a,M4(x,4,z-1.69));part(fl,new T.BoxGeometry(.08,4.1,.12),0xc9a24a,M4(x,4,z+1.69));
     part(fl,new T.BoxGeometry(.1,.05,.9),0x2a2a2e,M4(x+p[2]*.07,6.28,z))});
   vm(fl,new T.MeshPhongMaterial({vertexColors:!0,shininess:80,specular:0x887755}));
   [[-14.7,-16],[14.7,-9.5],[14.7,-28.5]].forEach(p=>{const s=glowSp();s.scale.set(3.2,2.2,1);s.position.set(p[0]*.99,6.0,p[1]);scene.add(s)})}

  // ================= VIP LOUNGE =================
  {const VX=12,VZ0=-54.4,VZ1=-38.5,CZ=(VZ0+VZ1)/2;
   // floor
   const cF=carpetT("#262b3c","#d9b24a","#ff3ea5");plane(24,16,new T.MeshBasicMaterial({map:cF,color:0xdcdcdc}),0,.016,CZ-.05,0,-PI/2,scene,10,6.7);
   // wallpaper + wainscot
   const vp=rep(tex(256,256,(x,w,h)=>{x.fillStyle="#3a0b1c";x.fillRect(0,0,w,h);x.strokeStyle="rgba(246,211,107,.28)";x.lineWidth=2;for(const [ox,oy] of[[0,0],[128,128]]){x.beginPath();x.moveTo(ox+64,oy+6);x.bezierCurveTo(ox+104,oy+30,ox+104,oy+98,ox+64,oy+122);x.bezierCurveTo(ox+24,oy+98,ox+24,oy+30,ox+64,oy+6);x.stroke();x.fillStyle="rgba(246,211,107,.4)";x.beginPath();x.arc(ox+64,oy+64,8,0,7);x.fill();x.fillStyle="rgba(255,62,165,.22)";x.beginPath();x.ellipse(ox+64,oy+64,5,30,0,0,7);x.fill()}noise(x,w,h,2500,.06)}),1,1);
   dress(-VX,VZ1,-VX,VZ0,8,1,0,vp);dress(VX,VZ1,VX,VZ0,8,-1,0,vp);dress(-VX,VZ0,VX,VZ0,8,0,1,vp);dress(-VX,VZ1-.01,-3.2,VZ1-.01,8,0,-1,vp);dress(3.2,VZ1-.01,VX,VZ1-.01,8,0,-1,vp);
   // ceiling
   plane(24,16,new T.MeshBasicMaterial({map:ceilT,color:0xa88a8a}),0,7.98,CZ-.05,0,PI/2,scene,12,8);
   const dl=[];for(const x of[-9,-3,3,9])for(const z of[-41.5,-46.4,-51.3])dl.push([x,z]);
   mkInst(new T.CircleGeometry(.17,16).rotateX(PI/2),warm,dl,(M,p)=>M.makeTranslation(p[0],7.97,p[1]));
   // column dressing (base + capital)
   {const cl=[];for(const x of[-11.5,11.5])for(const z of[-39,-54]){part(cl,new T.BoxGeometry(1.0,.3,1.0),0xc9a24a,M4(x,.15,z));part(cl,new T.BoxGeometry(.9,.12,.9),0xe0b040,M4(x,.36,z));part(cl,new T.BoxGeometry(1.0,.3,1.0),0xc9a24a,M4(x,7.85,z));part(cl,new T.BoxGeometry(.9,.12,.9),0xe0b040,M4(x,7.64,z))}
    vm(cl,new T.MeshPhongMaterial({vertexColors:!0,shininess:80,specular:0x998866}))}
   // sconces
   for(const z of[-41.5,-51.3]){sconce(-11.94,3.4,z,PI/2,2);sconce(11.94,3.4,z,-PI/2,2)}
   // chandeliers
   {const gl=[],cr=[],bu=[],bl=[],CH=[[0,-46.4,1.5],[0,-41.2,.8],[0,-51.6,.8]];
    CH.forEach(([cx,cz,s])=>{/* modern ring pendant (replaces the old chandelier) */{const y=6.7;part(gl,new T.CylinderGeometry(.012,.012,8-y,6),0x8a8f98,M4(cx,y+(8-y)/2,cz));part(gl,new T.TorusGeometry(.95*s,.045*s,12,96),0xd9b24a,M4(cx,y,cz,PI/2));part(bl,new T.CylinderGeometry(.9*s,.9*s,.03,64),0x23262c,M4(cx,y+.03,cz));part(bu,new T.TorusGeometry(.86*s,.022*s,8,96),0xfff3d6,M4(cx,y-.02,cz,PI/2));part(cr,new T.CylinderGeometry(.7*s,.7*s,.01,48),0xdff3ff,M4(cx,y-.005,cz));const sp=glowSp();sp.scale.setScalar(4.5*s);sp.position.set(cx,y,cz);scene.add(sp);return}const y=6.3,h=8-y;part(gl,new T.CylinderGeometry(.02*s,.02*s,h,6),0xc9a24a,M4(cx,y+h/2,cz));part(gl,new T.CylinderGeometry(.16*s,.16*s,.03,16),0xc9a24a,M4(cx,7.98,cz));part(gl,new T.CylinderGeometry(.05*s,.07*s,.55*s,10),0xe0b040,M4(cx,y,cz));part(gl,new T.SphereGeometry(.09*s,12,8),0xf6d36b,M4(cx,y-.32*s,cz));
      for(const [R0,yy] of[[.95*s,y+.1*s],[.55*s,y+.34*s]]){const tg=new T.TorusGeometry(R0,.03*s,8,40);part(gl,tg,0xe0b040,M4(cx,yy,cz,PI/2));const N=R0>.7*s?16:10;for(let i=0;i<N;i++){const a=i/N*PI*2,px=cx+Math.cos(a)*R0,pz=cz+Math.sin(a)*R0;part(gl,new T.CylinderGeometry(.04*s,.028*s,.06*s,8),0xe0b040,M4(px,yy+.03*s,pz));part(bl,new T.CylinderGeometry(.016*s,.016*s,.12*s,6),0xfff3d6,M4(px,yy+.12*s,pz));part(bu,new T.SphereGeometry(.026*s,8,6),0xffe2b0,M4(px,yy+.2*s,pz));part(cr,new T.CylinderGeometry(.03*s,0,.14*s,4),0xdff3ff,M4(px,yy-.09*s,pz));part(cr,new T.CylinderGeometry(.02*s,0,.1*s,4),0xdff3ff,M4(px+Math.cos(a)*.0,yy-.2*s,pz))}}
      for(let i=0;i<8;i++){const a=i/8*PI*2;part(gl,new T.BoxGeometry(.9*s,.025*s,.025*s),0xe0b040,M4(cx+Math.cos(a)*.45*s,y+.1*s,cz+Math.sin(a)*.45*s,0,-a,0))}
      const sp=glowSp();sp.scale.setScalar(6*s);sp.position.set(cx,y+.2*s,cz);scene.add(sp)});
    vm(gl,new T.MeshPhongMaterial({vertexColors:!0,shininess:100,specular:0xaa9966}));vm(bl,new T.MeshPhongMaterial({vertexColors:!0}));vm(bu,new T.MeshBasicMaterial({vertexColors:!0,toneMapped:!1}));
    vm(cr,new T.MeshPhongMaterial({vertexColors:!0,shininess:120,specular:0xffffff,transparent:!0,opacity:.78,emissive:0x405060}))}
   // --- leaderboard wall display ---
   const LB=cv(1024,600),lx=LB.getContext("2d"),lbT=ctex(LB);
   // real server leaderboard, pushed over the lobby connection (mp.js -> window.__lb). no demo names.
   const escH=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
   const lbState=()=>{const M=window.__mp,lb=window.__lb;if(!M||!M.on)return{kind:"solo"};if(!lb)return{kind:"loading"};return{kind:"live",rows:lb.rows||[],ct:lb.contest||null}};
   const clip=(x,t,max)=>{t=String(t);if(x.measureText(t).width<=max)return t;while(t.length>1&&x.measureText(t+"…").width>max)t=t.slice(0,-1);return t+"…"};
   let lbKey="";
   const board=()=>{const S=lbState(),key=JSON.stringify(S);if(key===lbKey)return;lbKey=key;
     const g=lx.createLinearGradient(0,0,0,600);g.addColorStop(0,"#0d0a18");g.addColorStop(1,"#150a22");lx.fillStyle=g;lx.fillRect(0,0,1024,600);lx.strokeStyle="rgba(246,211,107,.55)";lx.lineWidth=3;lx.strokeRect(14,14,996,572);
     lx.font='700 64px "Bowlby One", Impact, sans-serif';lx.textAlign="left";lx.textBaseline="middle";lx.fillStyle="#f6d36b";lx.fillText("LEADERBOARD",50,64);
     lx.fillStyle="#b6ff00";rr(lx,780,36,190,56,12);lx.fill();tx(lx,"LIVE",875,65,32,"#14081f");
     const msg=t=>{lx.textAlign="center";tx(lx,t,512,320,40,"#fff7e6");lx.textAlign="left"};
     if(S.kind==="solo")msg("go online to see the live board");
     else if(S.kind==="loading")msg("loading the live board…");
     else if(!S.rows.length)msg("no scores yet. be the first. 41.");
     else{const ct=S.ct&&S.ct.state==="running"?S.ct:null,list=S.rows.slice(0,ct?6:8),step=ct?52:54;
       list.forEach((r,i)=>{const y=(ct?132:140)+i*step,col=i<3?["#f6d36b","#e6e6f0","#e09a5b"][i]:"#fff7e6";lx.fillStyle="rgba(255,255,255,.05)";lx.fillRect(34,y+step/2-3,956,1);tx(lx,(i+1)+".",90,y,30,col,"right");tx(lx,clip(lx,r.name,600),120,y,30,col,"left");tx(lx,r.pts+" pts",975,y,30,"#b6ff00","right")});
       if(ct){const t=(ct.top||[]).slice(0,3).map((r,i)=>["🥇","🥈","🥉"][i]+" "+r.name+" "+r.pts).join("    ");tx(lx,"🏆 contest top 3:  "+(t||"no scores yet"),50,548,26,"#f6d36b","left")}}
     tx(lx,"server points · all games count · points only",512,578,20,"rgba(255,247,230,.6)");lbT.needsUpdate=!0};
   board();addEventListener("f41lb",()=>{lbKey="";board()});
   const wood=phg(0x2a140c,{shininess:60,specular:0x664433});
   box(8.9,5.5,.16,wood,0,4.2,-54.3);box(8.5,5.1,.08,gold,0,4.2,-54.2);box(8.3,4.9,.05,lam(0x050508),0,4.2,-54.15);
   plane(8.2,4.8,new T.MeshBasicMaterial({map:lbT,toneMapped:!1}),0,4.2,-54.1);
   box(2.6,.1,.3,gold,0,7.0,-54.1);{const s=glowSp();s.scale.set(7,3,1);s.position.set(0,6.7,-53.9);scene.add(s)}
   // --- tournament placard (left wall) ---
   const TB=tex(640,560,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,"#120a1d");g.addColorStop(1,"#0a0610");x.fillStyle=g;x.fillRect(0,0,w,h);x.strokeStyle="#c9a24a";x.lineWidth=8;x.strokeRect(10,10,w-20,h-20);x.lineWidth=2;x.strokeRect(24,24,w-48,h-48);
     txt(x,"THE VIP",w/2,96,76,"#f6d36b","#14081f","Bowlby One");txt(x,"WING",w/2,172,56,"#fff7e6","#14081f","Bowlby One");
     ["weekly · skill games only","points only. no real money.","climb the board. that is it."].forEach((s,i)=>tx(x,s,w/2,254+i*54,27,"#e6dff0","center",400));
     x.fillStyle="#ff3ea5";rr(x,110,430,w-220,64,14);x.fill();tx(x,"HOLDERS CONTEST · SEE THE BOARD",w/2,463,26,"#14081f")});
   {const wl=box(.12,3.8,4.3,wood,-11.93,3.4,-46.4);box(.06,3.6,4.1,gold,-11.9,3.4,-46.4);plane(3.9,3.4,new T.MeshBasicMaterial({map:TB,toneMapped:!1}),-11.86,3.4,-46.4,PI/2)}
   // --- framed coin art (right wall) ---
   {box(.12,3.8,4.3,wood,11.93,3.4,-46.4);box(.06,3.6,4.1,gold,11.9,3.4,-46.4);
    const CA=tex(512,512,(x,w,h)=>{const g=x.createRadialGradient(256,256,20,256,256,320);g.addColorStop(0,"#4a1a7a");g.addColorStop(1,"#0d0620");x.fillStyle=g;x.fillRect(0,0,w,h);x.strokeStyle="rgba(246,211,107,.4)";x.lineWidth=2;for(let i=0;i<5;i++){x.beginPath();x.arc(256,236,150+i*22,0,7);x.stroke()}tx(x,"WHY 41?",256,462,44,"#f6d36b");tx(x,"NOBODY KNOWS.",256,498,22,"#e6dff0","center",400)});
    plane(3.9,3.4,new T.MeshBasicMaterial({map:CA,toneMapped:!1}),11.86,3.4,-46.4,-PI/2);
    if(logoImg){const lg=cv(256,256),lc=lg.getContext("2d"),lt=ctex(lg),dr=()=>{lc.clearRect(0,0,256,256);if(logoOK())lc.drawImage(logoImg,0,0,256,256);lt.needsUpdate=!0};dr();logoImg.addEventListener("load",dr);plane(2.1,2.1,new T.MeshBasicMaterial({map:lt,transparent:!0,toneMapped:!1}),11.85,3.6,-46.4,-PI/2)}}
   for(const [px,sy] of[[-11.8,PI/2],[11.8,-PI/2]]){const s=glowSp();s.scale.set(4.5,2.6,1);s.position.set(px,5.7,-46.4);scene.add(s);box(.14,.07,1.2,gold,px,5.45,-46.4)}
   // --- trophy cases ---
   {const gl=[],cs=[];const marV=new T.MeshPhongMaterial({map:tex(128,128,(x,w,h)=>{x.fillStyle="#1d1124";x.fillRect(0,0,w,h);for(let i=0;i<8;i++){x.strokeStyle="rgba(255,255,255,.1)";x.lineWidth=1;x.beginPath();x.moveTo(Math.random()*w,0);x.lineTo(Math.random()*w,h);x.stroke()}noise(x,w,h,900,.06)}),shininess:90,specular:0x8888aa});
    for(const x of[-6.5,6.5]){const pd=box(1.3,1.0,1.3,marV,x,.5,-51.5);box(1.4,.1,1.4,gold,x,1.03,-51.5);box(1.38,.08,1.38,gold,x,.04,-51.5);
      part(gl,new T.BoxGeometry(.04,.95,.04),0xe0b040,M4(x-.52,1.55,-51.5-.52));part(gl,new T.BoxGeometry(.04,.95,.04),0xe0b040,M4(x+.52,1.55,-51.5-.52));part(gl,new T.BoxGeometry(.04,.95,.04),0xe0b040,M4(x-.52,1.55,-51.5+.52));part(gl,new T.BoxGeometry(.04,.95,.04),0xe0b040,M4(x+.52,1.55,-51.5+.52));part(gl,new T.BoxGeometry(1.08,.05,1.08),0xe0b040,M4(x,2.05,-51.5));
      const cup=new T.LatheGeometry([[0,0],[.16,0],[.18,.03],[.1,.06],[.04,.1],[.035,.22],[.07,.25],[.06,.28],[.2,.3],[.27,.46],[.28,.6],[.25,.64],[.22,.6],[.2,.46],[.11,.34],[0,.32]].map(p=>new T.Vector2(p[0],p[1])),28);part(gl,cup,0xf0c040,M4(x,1.08,-51.5));
      for(const s of[-1,1])part(gl,new T.TorusGeometry(.1,.012,6,14,PI),0xf0c040,M4(x+s*.3,1.5,-51.5,0,0,s>0?-PI/2:PI/2));
      part(gl,new T.BoxGeometry(.5,.14,.04),0xf6d36b,M4(x,1.12,-51.5+.34));
      const gc=new T.Mesh(new T.BoxGeometry(1.04,1.0,1.04),new T.MeshPhongMaterial({color:0xbfe8ff,transparent:!0,opacity:.1,shininess:120,specular:0xffffff,depthWrite:!1}));gc.position.set(x,1.55,-51.5);scene.add(gc);
      const sp=glowSp();sp.scale.set(3.2,3.2,1);sp.position.set(x,2.6,-51.5);scene.add(sp);P(x-.75,x+.75,-52.25,-50.75)}
    vm(gl,new T.MeshPhongMaterial({vertexColors:!0,shininess:110,specular:0xffeeaa,emissive:0x1a1000}))}
   // --- lounge seating ---
   {const sl=[],lt=0x6a1428,cu=0x7e1a34,ft=0xc9a24a;
    const sofa=(x,z,ry)=>{const m=M4(x,0,z,0,ry,0),a=(g,c,lx,ly,lz)=>part(sl,g,c,m.clone().multiply(M4(lx,ly,lz)));a(new T.BoxGeometry(2.2,.34,.9),lt,0,.34,0);a(new T.BoxGeometry(.98,.16,.74),cu,-.5,.55,.05);a(new T.BoxGeometry(.98,.16,.74),cu,.5,.55,.05);a(new T.BoxGeometry(2.2,.66,.24),lt,0,.78,-.34);a(new T.BoxGeometry(.26,.5,.9),lt,-1.05,.55,0);a(new T.BoxGeometry(.26,.5,.9),lt,1.05,.55,0);
      for(const [fx,fz] of[[-1,-1],[1,-1],[-1,1],[1,1]])a(new T.CylinderGeometry(.04,.025,.18,8),ft,fx*.98,.09,fz*.36);
      for(let i=0;i<9;i++)a(new T.SphereGeometry(.018,6,5),0xf0c040,-.75+i*.19,.98,-.215)};
    sofa(-11.4,-42.6,PI/2);sofa(11.4,-42.6,-PI/2);sofa(-11.4,-50.2,PI/2);sofa(11.4,-50.2,-PI/2);
    const tb=(x,z)=>{part(sl,new T.CylinderGeometry(.5,.5,.05,28),0x241628,M4(x,.5,z));part(sl,new T.CylinderGeometry(.52,.52,.02,28),0xc9a24a,M4(x,.48,z));part(sl,new T.CylinderGeometry(.05,.1,.46,10),ft,M4(x,.24,z));part(sl,new T.CylinderGeometry(.26,.26,.02,20),ft,M4(x,.01,z))};
    tb(-9.9,-42.6);tb(9.9,-42.6);tb(-9.9,-50.2);tb(9.9,-50.2);
    vm(sl,new T.MeshPhongMaterial({vertexColors:!0,shininess:55,specular:0x664444}));
    for(const x of[-11.4,11.4])for(const z of[-42.6,-50.2])P(x-.55,x+.55,z-1.15,z+1.15);
    for(const x of[-9.9,9.9])for(const z of[-42.6,-50.2])P(x-.5,x+.5,z-.5,z+.5)}
   // --- plants in the corners ---
   {const pl2=[[-11.2,-39.6],[11.2,-39.6],[-11.2,-53.4],[11.2,-53.4]],list=[];const lf=new T.ConeGeometry(.1,1.1,5).translate(0,.55,0);
    pl2.forEach(([x,z])=>{part(list,new T.CylinderGeometry(.36,.26,.6,14),0x2a1a3a,M4(x,.3,z));for(let j=0;j<18;j++){const yaw=j/18*PI*2,tilt=.25+Math.random()*.75,s=.8+Math.random()*.8,m=M4(x,.6,z,tilt*Math.cos(yaw),0,tilt*Math.sin(yaw));m.scale(new T.Vector3(1,s*1.3,1));part(list,lf,j%3?0x2f8a3a:0x3da64a,m)}P(x-.4,x+.4,z-.4,z+.4)});
    vm(list,new T.MeshLambertMaterial({vertexColors:!0}))}
   // --- vip station ---
   const vipOpen=()=>{if(window.__gameOn)return;const pt=innerWidth<innerHeight;enterGame("vip",pt?new T.Vector3(0,3.2,-41.6):new T.Vector3(0,2.5,-48.6),pt?new T.Vector3(0,3.6,-54.3):new T.Vector3(1.6,3.9,-54.3),[46,66]);hud.className="ghud dk";
     const S=lbState(),ct=S.kind==="live"&&S.ct&&S.ct.state==="running"?S.ct:null;
     const body=S.kind==="solo"?'<div class="gr">go online to see the live board</div>':S.kind==="loading"?'<div class="gr">loading the live board…</div>':!S.rows.length?'<div class="gr">no scores yet. be the first. 41.</div>'
       :'<table class="lbt" aria-label="live leaderboard"><tbody>'+S.rows.slice(0,8).map((r,i)=>'<tr><td>'+(i+1)+'</td><td>'+escH(r.name)+'</td><td>'+r.pts+'</td></tr>').join("")+'</tbody></table>'+(ct?'<div class="gr">🏆 contest top 3: '+((ct.top||[]).slice(0,3).map((r,i)=>["🥇","🥈","🥉"][i]+" "+escH(r.name)+" "+r.pts).join(" · ")||"no scores yet")+'</div>':"");
     hud.innerHTML='<div class="gt">vip leaderboard <span class="tag">live</span></div>'+body+'<div class="gb"><button class="btn ghost" id="gLeave">leave</button></div><div class="fine">server points. all games count. points only.</div>';hq("gLeave").onclick=leaveGame};
   X.push({x:0,z:-50,r:3.2,label:"vip leaderboard",action:vipOpen});
   let bacc=0;frameFns.push(dt=>{bacc+=dt;if(bacc>1.5){bacc=0;if(pl.z<-38)board()}});
   window.__arcX={vipOpen,openCab,BANKS,board}}
  window.__arc={BANKS,openCab,drawAttract};
}
