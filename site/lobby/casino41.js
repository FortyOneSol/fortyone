// 41 compound games + characters. assets: see /lobby/CREDITS.txt
import * as T from "/lobby/vendor/three.module.min.js";
import { GLTFLoader } from "/lobby/vendor/GLTFLoader.js";
import { MeshoptDecoder } from "/lobby/vendor/meshopt_decoder.module.js";

const KEY="f41lobby.v1";
const loadS=()=>{try{return JSON.parse(localStorage.getItem(KEY))||null}catch(e){return null}};
const saveS=s=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}};
const CHARS=[["male-casual","casual"],["female-casual","casual 2"],["male-suit","suit"],["female-suit","suit 2"],["female-formal","formal"],["male-worker","worker"],["male-punk","punk"],["female-witch","witch"],["male-spacesuit","astronaut"]];
const TINTS=[["none",null],["purple","#7a2cff"],["pink","#ff3ea5"],["lime","#b6ff00"]];
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const back=t=>{const c1=1.4,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const $=id=>document.getElementById(id);

export async function init(L){
  const scene=L.v,cam=L.j,pl=L.b,X=L.X,P=L.P,ke=/*MP*/n=>{const M=window.__mp;M&&M.on?M.sync():L.ke(n)},toast=L.Ae;
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const SN=n=>{window.__snd&&window.__snd.play(n)};const gl=u=>new Promise((res,rej)=>loader.load(u,res,undefined,rej));
  const saved=loadS();
  const st=Object.assign({char:"male-casual",tint:"none",cam:"first",pts:0,name:""},saved||{});
  if(st.pts>0)L.setPts(st.pts);
  let lastPts=L.getPts();
  setInterval(()=>{const p=L.getPts();if(p!==lastPts){lastPts=p;st.pts=p;saveS(st)}},700);

  let avatar=null,aMix=null,acts={},cur=null,aKey="",prevP=new T.Vector3(pl.x,0,pl.z);
  // ---------- frame loop hooks ----------
  const tweens=[],frameFns=[],mixers=new Set(),clock=new T.Clock();
  const tween=(ms,fn)=>new Promise(r=>tweens.push({t0:performance.now(),ms,fn,r}));
  const leaveHooks={};let game=null;const camP=new T.Vector3(),camQ=new T.Quaternion(),tgtP=new T.Vector3(),tgtQ=new T.Quaternion(),m4=new T.Matrix4(),UP=new T.Vector3(0,1,0);
  const setCam=(p,look)=>{tgtP.copy(p);m4.lookAt(p,look,UP);tgtQ.setFromRotationMatrix(m4)};
  L.be.push(()=>{const dt=Math.min(clock.getDelta(),.05),now=performance.now();
    for(let i=tweens.length-1;i>=0;i--){const w=tweens[i],k=Math.min(1,(now-w.t0)/w.ms);w.fn(k);if(k>=1){tweens.splice(i,1);w.r()}}
    mixers.forEach(m=>m.update(dt));frameFns.forEach(f=>f(dt,now/1000));
    if(game){const k=1-Math.pow(.002,dt);camP.lerp(tgtP,k);camQ.slerp(tgtQ,k);cam.position.copy(camP);cam.quaternion.copy(camQ)}
    else thirdPerson(dt)});

  const hud=$("ghud");let busy=!1;
  function enterGame(kind,p,look,fv){game=kind;window.__gameOn=!0;document.body.classList.add("ingame");camP.copy(cam.position);camQ.copy(cam.quaternion);setCam(p,look);cam.fov=fv?(innerWidth<innerHeight?fv[1]:fv[0]):(innerWidth<innerHeight?72:46);cam.updateProjectionMatrix();hud.hidden=!1;avatar&&(avatar.visible=!1)}
  function leaveGame(){if(busy)return;const k0=game;game=null;window.__gameOn=!1;document.body.classList.remove("ingame");hud.hidden=!0;hud.innerHTML="";hud.className="ghud";cam.fov=innerWidth<innerHeight?78:68;cam.updateProjectionMatrix();leaveHooks[k0]&&leaveHooks[k0]()}
  addEventListener("keydown",e=>{if(e.key==="Escape"&&game)leaveGame()});
  const fine='<div class="fine">points only. no real money, no bets, no wallet.</div>';

  const tex=(w,h,draw)=>{const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
  const txt=(x,s,X0,Y,size,fill,stroke="#14081f",font="Bowlby One")=>{x.font=size+'px "'+font+'", Impact, sans-serif';x.textAlign="center";x.textBaseline="middle";x.lineJoin="round";x.lineWidth=size*.16;x.strokeStyle=stroke;x.strokeText(s,X0,Y);x.fillStyle=fill;x.fillText(s,X0,Y)};
  const signMat=(l1,l2,col)=>new T.MeshBasicMaterial({transparent:!0,toneMapped:!1,side:T.DoubleSide,map:tex(1024,300,(x,w,h)=>{x.beginPath();x.roundRect(10,10,w-20,h-20,40);x.fillStyle="#14081f";x.fill();x.lineWidth=14;x.strokeStyle=col;x.shadowColor=col;x.shadowBlur=24;x.stroke();x.shadowBlur=0;txt(x,l1,w/2,h*.42,112,col,"#7a2cff");x.font='700 36px "Space Mono", monospace';x.fillStyle="#fff7e6";x.textAlign="center";x.fillText(l2,w/2,h*.8)})});

  const [tab,dl,sl]=await Promise.all([gl("/lobby/models/table.glb"),gl("/lobby/models/dealer.glb"),gl("/lobby/models/slot.glb")]);

  // ---------- BLACKJACK ----------
  const S=1.25,TBL=[[-7.5,-22],[-7.5,-28.5],[-7.5,-35],[7.5,-22],[7.5,-28.5]];
  let tx=TBL[0][0],tz=TBL[0][1];
  const table=tab.scene;table.scale.setScalar(S);table.position.set(tx,0,tz);scene.add(table);table.updateMatrixWorld(!0);
  let fy=0;for(const ox of[-.55,-.3,0,.3,.55])for(const oz of[-.3,-.1,.1,.3,.5]){const h=new T.Raycaster(new T.Vector3(tx+ox,3,tz+oz),new T.Vector3(0,-1,0)).intersectObject(table,!0)[0];h&&(fy=Math.max(fy,h.point.y))}
  const FY=(fy||.71*S)+.004,CY=FY+.016;
  const tt=new T.Mesh(new T.PlaneGeometry(.66*S,.22*S),new T.MeshBasicMaterial({transparent:!0,depthWrite:!1,toneMapped:!1,map:tex(1024,340,(x,w,h)=>{x.fillStyle="#ffb82b";x.textAlign="center";x.textBaseline="middle";const R=900,arc=(s,y,fs)=>{x.font='700 '+fs+'px "Space Mono", monospace';const n=s.length,span=fs*.62;for(let i=0;i<n;i++){const o=(i-(n-1)/2)*span,a=o/R;x.save();x.translate(w/2+Math.sin(a)*R,y+Math.cos(a)*R-R);x.rotate(-a);x.fillText(s[i],0,0);x.restore()}};arc("BLACKJACK PAYS 3 TO 2",125,60)})}));tt.rotation.x=-Math.PI/2;tt.position.set(tx,FY+.003,tz+.006*S);scene.add(tt);
  const bjSign=new T.Mesh(new T.PlaneGeometry(4,1.17),signMat("41 BLACKJACK","hit or stand · points only","#b6ff00"));bjSign.position.set(tx,3.6,tz-1.9);scene.add(bjSign);
  let shoeP=new T.Vector3(tx+.6*S,FY+.07,tz-.22*S);
  const shoe=new T.Mesh(new T.BoxGeometry(.16,.12,.26),new T.MeshLambertMaterial({color:0x1a1024}));shoe.position.copy(shoeP).add(new T.Vector3(0,-.01,-.05));shoe.rotation.x=-.25;scene.add(shoe);
  // dealers (one skinned model, cloned per table)
  const dealer=dl.scene;let neck=null;
  dealer.traverse(o=>{if(/pistol|gun|sword/i.test(o.name))o.visible=!1;if(o.isMesh){o.frustumCulled=!1;const n=o.material.name;if(n==="Suit")o.material.color.set("#20101c");if(n==="White")o.material.color.set("#f3efe6");if(n==="Tie")o.visible=!1}});
  dealer.updateMatrixWorld(!0);
  const db=new T.Box3().setFromObject(dealer),dh=db.max.y-db.min.y||1.8,DSC=window.__DS||1.9/dh;
  function skClone(src){const sl=new Map,cl=new Map,c=src.clone();const par=(a,b)=>{sl.set(b,a);cl.set(a,b);for(let i=0;i<a.children.length;i++)par(a.children[i],b.children[i])};par(src,c);
    c.traverse(n=>{if(!n.isSkinnedMesh)return;const sm=sl.get(n),sk=sm.skeleton;n.skeleton=sk.clone();n.bindMatrix.copy(sm.bindMatrix);n.skeleton.bones=sk.bones.map(b=>cl.get(b));n.bind(n.skeleton,n.bindMatrix)});return c}
  const clip=n=>dl.animations.find(a=>a.name===n);
  function dealerMove(a,ts=2.2){if(!a)return;a.reset();a.setLoop(T.LoopOnce,1);a.clampWhenFinished=!1;a.timeScale=ts;a.fadeIn(.1).play();const d=a.getClip().duration/ts;setTimeout(()=>a.fadeOut(.2),Math.max(100,d*1000-200))}
  const TB=[];
  TBL.forEach(([x,z],i)=>{const tbl=i?table.clone(!0):table;if(i){tbl.position.set(x,0,z);scene.add(tbl)}
    P(x-.95*S,x+.95*S,z-.5*S-.5,z+.5*S);
    if(i){const t2=tt.clone();t2.position.set(x,FY+.003,z+.006*S);scene.add(t2);const s2=bjSign.clone();s2.position.set(x,3.6,z-1.9);scene.add(s2);const sh2=shoe.clone();sh2.position.set(x+.6*S,FY+.06,z-.22*S-.05);scene.add(sh2)}
    const d=i?skClone(dealer):dealer;d.scale.setScalar(DSC);d.position.set(x,0,z-.5*S-.32);scene.add(d);d.updateMatrixWorld(!0);
    let nk=null;d.traverse(o=>{if(o.name==="Neck")nk=o});
    const mix=new T.AnimationMixer(d);const idle=mix.clipAction(clip("Idle_Neutral")||dl.animations[0]);idle.play();idle.time=i*.37;
    const it=clip("Interact")?mix.clipAction(clip("Interact")):null,wv=clip("Wave")?mix.clipAction(clip("Wave")):null;
    if(nk){const bow=new T.Group(),bm=new T.MeshLambertMaterial({color:0xff3ea5});for(const s of[-1,1]){const c=new T.Mesh(new T.ConeGeometry(.035,.06,4),bm);c.rotation.z=s*Math.PI/2;c.position.x=s*.03;bow.add(c)}bow.add(new T.Mesh(new T.SphereGeometry(.016,8,6),bm));
      const np=new T.Vector3();nk.getWorldPosition(np);bow.position.set(np.x,np.y-.02*DSC,np.z+.085*DSC);bow.scale.setScalar(DSC);scene.add(bow);nk.attach(bow)}
    TB.push({x,z,sp:new T.Vector3(x+.6*S,FY+.07,z-.22*S),mix,it,wv})});
  let dInt=TB[0].it,dWave=TB[0].wv,curTB=TB[0];
  {let q=0;frameFns.push(dt=>{q+=dt;if(q<.4)return;q=0;for(const t of TB)Math.hypot(pl.x-t.x,pl.z-t.z)<26?mixers.add(t.mix):mixers.delete(t.mix)})}
  // cards
  const CW=.12,CH=.168,cardGeo=new T.PlaneGeometry(CW,CH),tc={};
  const red=s=>s==="♥"||s==="♦";
  const PIPS={1:[[.5,.5]],2:[[.5,.2],[.5,.8]],3:[[.5,.2],[.5,.5],[.5,.8]],4:[[.3,.2],[.7,.2],[.3,.8],[.7,.8]],5:[[.3,.2],[.7,.2],[.5,.5],[.3,.8],[.7,.8]],6:[[.3,.2],[.7,.2],[.3,.5],[.7,.5],[.3,.8],[.7,.8]],7:[[.3,.2],[.7,.2],[.5,.35],[.3,.5],[.7,.5],[.3,.8],[.7,.8]],8:[[.3,.2],[.7,.2],[.5,.35],[.3,.5],[.7,.5],[.5,.65],[.3,.8],[.7,.8]],9:[[.3,.2],[.7,.2],[.3,.4],[.7,.4],[.5,.5],[.3,.6],[.7,.6],[.3,.8],[.7,.8]],10:[[.3,.2],[.7,.2],[.5,.3],[.3,.4],[.7,.4],[.3,.6],[.7,.6],[.5,.7],[.3,.8],[.7,.8]]};
  function faceTex(r,s){const k=r+s;if(tc[k])return tc[k];return tc[k]=tex(256,358,(x,w,h)=>{x.fillStyle="#fbf8f1";x.beginPath();x.roundRect(2,2,w-4,h-4,18);x.fill();x.strokeStyle="#c9c2b4";x.lineWidth=3;x.stroke();const col=red(s)?"#d4143c":"#16121c";x.fillStyle=col;x.textAlign="center";x.textBaseline="middle";
    const corner=()=>{x.font='700 40px Georgia, serif';x.fillText(r,30,36);x.font='34px Georgia, serif';x.fillText(s,30,72)};corner();x.save();x.translate(w,h);x.rotate(Math.PI);corner();x.restore();
    const n=r==="A"?1:+r;if(n){const big=n===1;for(const [px,py] of PIPS[n]){x.save();x.translate(w*(.18+px*.64),h*(.1+py*.8));py>.55&&x.rotate(Math.PI);x.font=(big?130:52)+'px Georgia, serif';x.fillText(s,0,0);x.restore()}}
    else{x.strokeStyle=col;x.lineWidth=4;x.strokeRect(58,58,w-116,h-116);const g=x.createLinearGradient(0,60,0,h-60);g.addColorStop(0,"#ffe9a8");g.addColorStop(1,"#f6d36b");x.fillStyle=g;x.fillRect(60,60,w-120,h-120);x.fillStyle=col;x.font='700 96px Georgia, serif';x.fillText(r,w/2,h/2-18);x.font='54px Georgia, serif';x.fillText(s,w/2,h/2+56);x.font='700 20px "Space Mono", monospace';x.fillStyle="#7a2cff";x.fillText("41",w/2,82)}})}
  const backMat=new T.MeshLambertMaterial({polygonOffset:!0,polygonOffsetFactor:-6,polygonOffsetUnits:-12,map:tex(256,358,(x,w,h)=>{x.fillStyle="#fbf8f1";x.beginPath();x.roundRect(2,2,w-4,h-4,18);x.fill();x.fillStyle="#5b1fb8";x.beginPath();x.roundRect(14,14,w-28,h-28,12);x.fill();x.strokeStyle="rgba(255,62,165,.55)";x.lineWidth=3;for(let i=-h;i<w+h;i+=18){x.beginPath();x.moveTo(i,14);x.lineTo(i+h,h);x.stroke();x.beginPath();x.moveTo(i+h,14);x.lineTo(i,h);x.stroke()}x.beginPath();x.arc(w/2,h/2,52,0,7);x.fillStyle="#14081f";x.fill();txt(x,"41",w/2,h/2+4,64,"#b6ff00")}),emissive:0x222222});
  function makeCard(c){const g=new T.Group(),m=faceTex(c.r,c.s),f=new T.Mesh(cardGeo,new T.MeshLambertMaterial({map:m,emissive:0xffffff,emissiveMap:m,emissiveIntensity:.35,polygonOffset:!0,polygonOffsetFactor:-6,polygonOffsetUnits:-12}));f.renderOrder=8;f.rotation.x=-Math.PI/2;g.add(f);const b=new T.Mesh(cardGeo,backMat);b.renderOrder=8;b.rotation.x=Math.PI/2;b.position.y=-.0006;g.add(b);g.userData.c=c;return g}
  let onTable=[];
  async function dealCard(c,dst,up){const card=makeCard(c);onTable.push(card);scene.add(card);card.position.copy(shoeP);card.rotation.set(0,.5,Math.PI);dealerMove(dInt);SN("deal");const p0=shoeP.clone();
    await tween(520,k=>{const e=ease(k);card.position.lerpVectors(p0,dst,e);card.position.y+=Math.sin(Math.PI*k)*.07;card.rotation.y=.5*(1-e)});if(up)await flip(card);return card}
  const flip=c=>{SN("flip");const y=c.position.y;return tween(300,k=>{c.rotation.z=Math.PI*(1-ease(k));c.position.y=y+Math.sin(Math.PI*k)*.06})};
  async function sweep(){if(!onTable.length)return;const cs=onTable;onTable=[];const ps=cs.map(c=>c.position.clone()),to=new T.Vector3(tx-.62*S,CY+.01,tz-.2*S);await tween(380,k=>cs.forEach((c,i)=>c.position.lerpVectors(ps[i],to,ease(k))));cs.forEach(c=>scene.remove(c))}
  const pSpot=i=>new T.Vector3(tx-.1+i*.07,CY+i*.0025,tz+.18*S-i*.014),dSpot=i=>new T.Vector3(tx-.07+i*.135,CY+i*.0025,tz-.15*S);
  let deck=[],ph=[],dhand=[],hole=null,live=!1;
  const mk=()=>{deck=[];for(const s of"♠♥♦♣")for(const r of["A","2","3","4","5","6","7","8","9","10","J","Q","K"])deck.push({r,s});for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}};
  const val=h=>{let t=0,n=0;for(const c of h)t+=c.r==="A"?(n++,11):"JQK".includes(c.r)?10:+c.r;for(;t>21&&n;)t-=10,n--;return t};
  const draw=()=>(deck.length<12&&mk(),deck.pop());
  let lastTB=null;TB.forEach(t=>X.push({x:t.x,z:t.z+.5*S+1.1,r:1.5,label:"41 blackjack",action:()=>openBJ(t)}));
  function bjUI(){const q=id=>hud.querySelector("#"+id);return{D:q("bjD"),P:q("bjP"),R:q("bjR"),deal:q("bjDeal"),hit:q("bjHit"),stand:q("bjStand")}}
  function openBJ(t){if(t&&t!==curTB||!lastTB){curTB=t||curTB}if(lastTB&&lastTB!==curTB){onTable.forEach(c=>scene.remove(c));onTable=[];ph=[];dhand=[];hole=null;live=!1}lastTB=curTB;tx=curTB.x;tz=curTB.z;shoeP=curTB.sp;dInt=curTB.it;dWave=curTB.wv;const pt=innerWidth<innerHeight;enterGame("bj",pt?new T.Vector3(tx,2.3,tz+.5*S+1.8):new T.Vector3(tx,2.05,tz+.5*S+1.75),pt?new T.Vector3(tx,.8,tz-.3):new T.Vector3(tx,1.2,tz-.4));
    hud.innerHTML='<div class="gt">41 blackjack <span class="tag pk">points only</span></div><div class="gs"><span>dealer <b id="bjD">–</b></span><span>you <b id="bjP">–</b></span></div><div class="gr" id="bjR">deal when ready.</div><div class="gb"><button class="btn" id="bjDeal">deal</button><button class="btn" id="bjHit" disabled>hit</button><button class="btn ghost" id="bjStand" disabled>stand</button><button class="btn ghost" id="gLeave">leave</button></div><div class="fine">win +41 pts · blackjack +62 · points only. no real money, no bets.</div>';
    const u=bjUI();hud.querySelector("#gLeave").onclick=leaveGame;u.deal.onclick=bjDeal;u.hit.onclick=bjHit;u.stand.onclick=bjStand;dealerMove(dWave,1.4)}
  const setB=(d,h,s)=>{const u=bjUI();if(!u.deal)return;u.deal.disabled=!d;u.hit.disabled=!h;u.stand.disabled=!s;hud.querySelector("#gLeave").disabled=busy};
  const show=(hid)=>{const u=bjUI();if(!u.P)return;u.P.textContent=val(ph);u.D.textContent=hid?val([dhand[0]])+" + ?":val(dhand)};
  async function bjEnd(m,p){live=!1;if(hole&&hole.rotation.z>1){await flip(hole)}show(!1);const u=bjUI();u.R&&(u.R.textContent=m);p?(ke(p),toast("+"+p+" pts. points only. 😎"),SN(p>41?"win":"small"),setTimeout(()=>SN("chips"),250)):/push/.test(m)||SN("lose");busy=!1;setB(1,0,0);bjUI().deal&&(bjUI().deal.textContent="deal again")}
  async function bjDeal(){if(busy)return;if(window.__mp&&window.__mp.on)return bjDealMP();busy=!0;setB(0,0,0);bjUI().R.textContent="dealing…";await sweep();ph=[];dhand=[];
    ph.push(draw());await dealCard(ph[0],pSpot(0),!0);dhand.push(draw());await dealCard(dhand[0],dSpot(0),!0);
    ph.push(draw());await dealCard(ph[1],pSpot(1),!0);show(!0);dhand.push(draw());hole=await dealCard(dhand[1],dSpot(1),!1);show(!0);
    const pb=val(ph)===21,dbj=val(dhand)===21;if(pb||dbj)return bjEnd(pb&&dbj?"both blackjack. push.":pb?"blackjack! +62 pts.":"dealer blackjack. nobody knows how.",pb&&!dbj?62:0);
    live=!0;busy=!1;bjUI().R.textContent="hit or stand?";setB(0,1,1)}
  async function bjHit(){if(!live||busy)return;if(window.__mp&&window.__mp.on)return bjHitMP();busy=!0;setB(0,0,0);const c=draw();ph.push(c);await dealCard(c,pSpot(ph.length-1),!0);show(!0);const t=val(ph);
    if(t>21)return bjEnd("bust at "+t+". that's the point.",0);busy=!1;if(t===21)return bjStand();setB(0,1,1)}
  async function bjStand(){if(!live||busy)return;if(window.__mp&&window.__mp.on)return bjStandMP();busy=!0;live=!1;setB(0,0,0);bjUI().R.textContent="dealer flips…";await flip(hole);show(!1);await sleep(350);
    while(val(dhand)<17){const c=draw();dhand.push(c);await dealCard(c,dSpot(dhand.length-1),!0);show(!1);await sleep(250)}
    const p=val(ph),d=val(dhand);bjEnd(d>21?"dealer busts at "+d+". +41 pts.":p>d?p+" beats "+d+". +41 pts.":p===d?"push at "+p+".":"dealer "+d+" beats "+p+".",d>21||p>d?41:0)}

  /*MP*/ // ---- online blackjack: the server shuffles/deals; the hole card is only revealed by the server
  const MPc=s=>({r:s.slice(0,-1),s:s.slice(-1)});
  function holeSet(cs){if(!cs||!hole)return;const c=MPc(cs);dhand[1]=c;const nc=makeCard(c);nc.position.copy(hole.position);nc.rotation.copy(hole.rotation);scene.add(nc);scene.remove(hole);const k=onTable.indexOf(hole);k>=0&&(onTable[k]=nc);hole=nc}
  function bjOff(e){busy=!1;live=!1;const u=bjUI();u.R&&(u.R.textContent=e&&e.message==="slow"?"easy. one hand at a time.":"connection lost. try again.");setB(1,0,0)}
  async function bjDealMP(){busy=!0;setB(0,0,0);bjUI().R.textContent="dealing…";let r;try{r=await window.__mp.call("bj","deal")}catch(e){return bjOff(e)}await sweep();ph=[];dhand=[];
    ph.push(MPc(r.p[0]));await dealCard(ph[0],pSpot(0),!0);dhand.push(MPc(r.d[0]));await dealCard(dhand[0],dSpot(0),!0);
    ph.push(MPc(r.p[1]));await dealCard(ph[1],pSpot(1),!0);show(!0);dhand.push({r:"A",s:"♠"});hole=await dealCard(dhand[1],dSpot(1),!1);show(!0);
    if(r.done){holeSet(r.d[1]);return bjEnd(r.code==="pushbj"?"both blackjack. push.":r.code==="pbj"?"blackjack! +62 pts.":"dealer blackjack. nobody knows how.",r.win)}
    live=!0;busy=!1;bjUI().R.textContent="hit or stand?";setB(0,1,1)}
  async function bjHitMP(){busy=!0;setB(0,0,0);let r;try{r=await window.__mp.call("bj","hit")}catch(e){return bjOff(e)}const c=MPc(r.p[r.p.length-1]);ph.push(c);await dealCard(c,pSpot(ph.length-1),!0);show(!0);
    if(r.done){holeSet(r.d[1]);return bjEnd("bust at "+r.pv+". that's the point.",0)}busy=!1;if(r.pv===21)return bjStand();setB(0,1,1)}
  async function bjStandMP(){busy=!0;live=!1;setB(0,0,0);bjUI().R.textContent="dealer flips…";let r;try{r=await window.__mp.call("bj","stand")}catch(e){return bjOff(e)}holeSet(r.d[1]);await flip(hole);show(!1);await sleep(350);
    for(let i=2;i<r.d.length;i++){const c=MPc(r.d[i]);dhand.push(c);await dealCard(c,dSpot(dhand.length-1),!0);show(!1);await sleep(250)}
    const p=r.pv,d=r.dv;bjEnd(d>21?"dealer busts at "+d+". +41 pts.":p>d?p+" beats "+d+". +41 pts.":p===d?"push at "+p+".":"dealer "+d+" beats "+p+".",r.win)}

  // ---------- SLOTS ----------
  const mx=-14.45,mz=-32;let cz=mz;const SYM=["41","😎","🪙","✈️","💎","🔥"];
  function reelTex(blur){return tex(768,160,(x,w,h)=>{x.fillStyle="#fff7e6";x.fillRect(0,0,w,h);for(let i=0;i<6;i++){x.save();x.translate(i*128+64,h/2);x.rotate(Math.PI/2);if(SYM[i]==="41")txt(x,"41",0,4,76,"#ff3ea5");else{x.font='76px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';x.textAlign="center";x.textBaseline="middle";x.fillText(SYM[i],0,4)}x.restore();x.fillStyle="rgba(20,8,31,.18)";x.fillRect(i*128,0,2,h)}
    const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,"rgba(0,0,0,.25)");g.addColorStop(.2,"rgba(0,0,0,0)");g.addColorStop(.8,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(0,0,0,.25)");x.fillStyle=g;x.fillRect(0,0,w,h);
    if(blur){const c2=document.createElement("canvas");c2.width=w;c2.height=h;c2.getContext("2d").drawImage(x.canvas,0,0);x.fillStyle="#fff7e6";x.fillRect(0,0,w,h);x.globalAlpha=.16;for(let o=-56;o<=56;o+=8){x.drawImage(c2,o,0);x.drawImage(c2,o+w,0);x.drawImage(c2,o-w,0)}x.globalAlpha=1}})}
  const sharpT=reelTex(!1),blurT=reelTex(!0);sharpT.wrapS=blurT.wrapS=T.RepeatWrapping;
  const sharpM=new T.MeshLambertMaterial({map:sharpT,emissive:0xffffff,emissiveMap:sharpT,emissiveIntensity:.55}),blurM=new T.MeshLambertMaterial({map:blurT,emissive:0xffffff,emissiveMap:blurT,emissiveIntensity:.55});
  const reelGeo=new T.CylinderGeometry(.212,.212,.13,48,1,!0).rotateZ(Math.PI/2);
  const TH=i=>(i+.5)/6*Math.PI*2;
  function rig(root,seed){const reels=[];for(let n=1;n<=3;n++){const r=root.getObjectByName("reel-"+n),d=root.getObjectByName("reel-"+n+"-drum");if(!r)continue;d&&(d.visible=!1);const m=new T.Mesh(reelGeo,sharpM);r.add(m);r.rotation.x=TH((seed+n*2)%6);reels.push({node:r,mesh:m,spin:!1,sp:0})}return reels}
  const NS=6,SLZ=[];for(let k=0;k<NS;k++)SLZ.push(mz+(k-(NS-1)/2)*1.05);
  const SM=[];let mach,reels,lever;
  const topG=new T.PlaneGeometry(1.05,.36),topM=signMat("41 SLOTS","3× 41 = jackpot · points only","#ff3ea5");
  SLZ.forEach((z,k)=>{const c=sl.scene.clone(!0);c.position.set(mx,0,z);c.rotation.y=Math.PI/2;scene.add(c);const rg=rig(c,k%6),lv=c.getObjectByName("lever");const tp=new T.Mesh(topG,topM);tp.position.set(0,2.47,.05);c.add(tp);SM.push({c,rg,lv,z})});
  P(mx-.38,mx+.38,SLZ[0]-.55,SLZ[NS-1]+.55);
  mach=SM[2].c;reels=SM[2].rg;lever=SM[2].lv;cz=SM[2].z;
  const wsign=new T.Mesh(new T.PlaneGeometry(4,1.17),signMat("41 SLOTS","pull the lever · points only","#ff3ea5"));wsign.position.set(-14.95,4.4,mz);wsign.rotation.y=Math.PI/2;scene.add(wsign);
  // bulbs
  const bp=[];for(let i=0;i<12;i++)bp.push([-.55+i*.1,2.68,.07]),bp.push([-.55+i*.1,2.26,.07]);for(let i=0;i<9;i++)bp.push([-.53,.3+i*.2,.36]),bp.push([.53,.3+i*.2,.36]);
  const bulbs=new T.InstancedMesh(new T.SphereGeometry(.022,8,6),new T.MeshBasicMaterial({toneMapped:!1}),bp.length);const mm=new T.Matrix4();bp.forEach((p,i)=>{mm.makeTranslation(p[0],p[1],p[2]);bulbs.setMatrixAt(i,mm)});SM[0].c.add(bulbs);const bulbs2=SM.slice(1).map(s=>{const b=new T.InstancedMesh(bulbs.geometry,bulbs.material,bp.length);b.instanceMatrix=bulbs.instanceMatrix;s.c.add(b);return b});
  const cY=new T.Color(0xffe53b),cD=new T.Color(0x5a3d10),cP=new T.Color(0xff3ea5),cL=new T.Color(0xb6ff00);let winT=0,lastTick=-1;
  frameFns.push((dt,t)=>{const tick=Math.floor(t*(winT>0?14:5));if(tick!==lastTick){lastTick=tick;for(let i=0;i<bp.length;i++)bulbs.setColorAt(i,winT>0?((i+tick)%2?cP:cL):((i+tick)%3===0?cD:cY));bulbs.instanceColor.needsUpdate=!0;bulbs2.forEach(b=>b.instanceColor=bulbs.instanceColor)}winT=Math.max(0,winT-dt);
    for(const m of SM)for(const r of m.rg)if(r.spin)r.node.rotation.x+=r.sp*dt});
  // coins
  const logoT=await new Promise(r=>new T.TextureLoader().load("/lobby/logo-256.webp",t=>{t.colorSpace=T.SRGBColorSpace;t.center.set(.5,.5);t.rotation=window.__COINROT===void 0?Math.PI/2:window.__COINROT;r(t)},void 0,()=>r(null)));
  const coinGeo=new T.CylinderGeometry(.055,.055,.012,18),coinMats=[new T.MeshLambertMaterial({color:0xe0b43a,emissive:0x4a3000}),logoT?new T.MeshBasicMaterial({map:logoT,toneMapped:!1}):new T.MeshLambertMaterial({color:0xf6d36b})];
  function coinBurst(n=30){const o=mach.localToWorld(new T.Vector3(0,1.25,.4));const cs=[];for(let i=0;i<n;i++){const c=new T.Mesh(coinGeo,[coinMats[0],coinMats[1],coinMats[1]]);c.position.copy(o);c.userData.v=new T.Vector3(1+Math.random()*2,4.6+Math.random()*3,(Math.random()-.5)*3);c.userData.w=new T.Vector3(Math.random()*12,Math.random()*8,0);scene.add(c);cs.push(c)}
    let life=2.8;const f=dt=>{life-=dt;for(const c of cs){const v=c.userData.v;v.y-=9*dt;c.position.addScaledVector(v,dt);if(c.position.y<.03){c.position.y=.03;v.y*=-.35;v.x*=.6;v.z*=.6}c.rotation.x+=c.userData.w.x*dt;c.rotation.y+=c.userData.w.y*dt}if(life<=0){cs.forEach(c=>scene.remove(c));frameFns.splice(frameFns.indexOf(f),1)}};frameFns.push(f)}
  SM.forEach(m=>X.push({x:mx+1.25,z:m.z,r:.62,label:"41 slots",action:()=>openSlots(m)}));
  function openSlots(m){if(m){mach=m.c;reels=m.rg;lever=m.lv;cz=m.z}enterGame("slots",new T.Vector3(mx+1.3,1.62,cz),new T.Vector3(mx,1.42,cz));
    hud.innerHTML='<div class="gt">41 slots <span class="tag pk">points only</span></div><div class="gr" id="slR">pull the lever.</div><div class="gb"><button class="btn" id="slSpin">pull the lever</button><button class="btn ghost" id="gLeave">leave</button></div><div class="fine">3× 41 = +410 · three of a kind +41 · two 41s +10 · points only. no real money.</div>';
    hud.querySelector("#gLeave").onclick=leaveGame;hud.querySelector("#slSpin").onclick=spin}
  const pick=()=>Math.random()<.22?0:1+Math.floor(Math.random()*5);
  async function spin(){if(busy)return;busy=!0;const R=hud.querySelector("#slR"),B=hud.querySelector("#slSpin"),Lv=hud.querySelector("#gLeave");B.disabled=Lv.disabled=!0;R.textContent="spinning…";
    let out;if(window.__mp&&window.__mp.on){try{out=(await window.__mp.call("slot","spin")).out}catch(e){busy=!1;B.disabled=Lv.disabled=!1;R.textContent=e&&e.message==="slow"?"easy. the reels are still warm.":"connection lost. try again.";return}}else{const rg=window.__lobby&&window.__lobby.nextSpin;window.__lobby&&(window.__lobby.nextSpin=null);out=rg||[pick(),pick(),pick()]}
    SN("lever");if(lever)await tween(240,k=>{lever.rotation.x=1.15*ease(k)});
    reels.forEach(r=>{r.spin=!0;r.sp=0});window.__snd&&__snd.spinStart();const t0=performance.now();
    const ramp=f=>{const k=Math.min(1,(performance.now()-t0)/250);reels.forEach(r=>{if(r.spin)r.sp=22*k});k>=1&&reels.forEach(r=>r.mesh.material=blurM)};frameFns.push(ramp);
    lever&&tween(520,k=>{lever.rotation.x=1.15*(1-back(k))});
    await sleep(900);frameFns.splice(frameFns.indexOf(ramp),1);
    for(let i=0;i<reels.length;i++){const r=reels[i];await sleep(i?420:0);r.spin=!1;SN("thunk");i===reels.length-1&&window.__snd&&__snd.spinStop();const cur=r.node.rotation.x,base=TH(out[i]),tgt=base+Math.ceil((cur+Math.PI*2.2-base)/(Math.PI*2))*Math.PI*2;
      const dur=620;tween(dur,k=>{r.node.rotation.x=cur+(tgt-cur)*back(k);k>.45&&(r.mesh.material=sharpM)}).then(()=>{r.node.rotation.x=tgt%(Math.PI*2)})}
    await sleep(700);busy=!1;B.disabled=Lv.disabled=!1;B.textContent="pull again";
    const c=out.filter(x=>x===0).length;
    if(c===3){R.textContent="JACKPOT. 41 · 41 · 41. +410 pts. 😎";ke(410);toast("JACKPOT. three 41s. points only. 😎");SN("jackpot");winT=3;coinBurst(36);return}
    if(out[0]===out[1]&&out[1]===out[2]){R.textContent="three of a kind. +41 pts.";ke(41);SN("win");winT=2;coinBurst(14);return}
    if(c===2){R.textContent="two 41s. +10 pts. so close.";ke(10);SN("small");winT=.8;return}
    R.textContent=c?"one 41. nobody knows why. +1.":"no line. that's the point.";c?ke(1):SN("lose")}

  // ---------- CHARACTER + CAMERA ----------
  
  const SKIP=/skin|hair|eye|brow|moustache|beard/i;
  async function setChar(){const key=st.char;if(aKey===key&&avatar){tintAvatar();return}aKey=key;const g=await gl("/lobby/models/char-"+key+".glb").catch(()=>null);if(!g||aKey!==key)return;
    if(avatar){scene.remove(avatar);aMix&&mixers.delete(aMix)}avatar=g.scene;let big=null,bc=0;
    avatar.traverse(o=>{if(/pistol|gun|sword/i.test(o.name))o.visible=!1;if(o.isMesh){o.frustumCulled=!1;o.material.userData.c0=o.material.color.clone();const n=o.geometry.attributes.position.count;if(!SKIP.test(o.material.name)&&/body/i.test(o.name+" "+(o.parent&&o.parent.name))&&n>bc&&o.visible){bc=n;big=o.material}}});
    avatar.userData.tm=big;scene.add(avatar);avatar.updateMatrixWorld(!0);const bb=new T.Box3().setFromObject(avatar);avatar.scale.setScalar(1.95/((bb.max.y-bb.min.y)||1.8));
    aMix=new T.AnimationMixer(avatar);mixers.add(aMix);acts={};for(const n of["Idle","Walk","Run"]){const c=g.animations.find(a=>a.name===n);c&&(acts[n]=aMix.clipAction(c))}cur=null;play("Idle");tintAvatar();avatar.visible=st.cam==="third"&&!game}
  function tintAvatar(){const m=avatar&&avatar.userData.tm;if(!m)return;const t=TINTS.find(t=>t[0]===st.tint);t&&t[1]?m.color.set(t[1]):m.color.copy(m.userData.c0)}
  function play(n){const a=acts[n];if(!a||cur===a)return;a.reset().fadeIn(.2).play();cur&&cur.fadeOut(.2);cur=a}
  const fwd=new T.Vector3(),head=new T.Vector3();
  const TPC=matchMedia("(pointer:coarse)").matches||"ontouchstart"in window;function thirdPerson(dt){if(!avatar)return;const gy=window.__gy?window.__gy(pl.x,pl.z):0;avatar.position.set(pl.x,gy,pl.z);avatar.rotation.y=pl.yaw+Math.PI;const sp=Math.hypot(pl.x-prevP.x,pl.z-prevP.z)/Math.max(dt,1e-3);prevP.set(pl.x,0,pl.z);play(sp>7.5?"Run":sp>.6?"Walk":"Idle");
    if(st.cam!=="third"){avatar.visible=!1;return}avatar.visible=!0;const hy=(TPC&&pl.vy!==void 0)?pl.vy:pl.yaw,hp=(TPC&&pl.vp!==void 0)?pl.vp:pl.pitch;fwd.set(-Math.sin(hy),0,-Math.cos(hy));head.set(pl.x,1.7+gy,pl.z);const d0=3.2;let d=d0;for(let s=.5;s<=d0;s+=.25){const px=head.x-fwd.x*s,pz=head.z-fwd.z*s;if(L.R.some(r=>px>r.x0-.35&&px<r.x1+.35&&pz>r.z0-.35&&pz<r.z1+.35)){d=Math.max(.6,s-.5);break}}avatar.visible=d>1.1;const q=d/d0;
    cam.position.copy(head).addScaledVector(fwd,-d);cam.position.y=1.7+gy+(.9-hp*1.6)*q;cam.lookAt(head.x+fwd.x*2,1.45+gy+hp*1.6,head.z+fwd.z*2)}
  const camBtn=$("camBtn");const camLbl=()=>camBtn&&(camBtn.textContent=st.cam==="third"?"👁 1st person (v)":"🎥 3rd person (v)");
  function toggleCam(){st.cam=st.cam==="third"?"first":"third";saveS(st);camLbl();if(st.cam==="third")setChar();else if(avatar)avatar.visible=!1}
  camBtn&&(camBtn.onclick=e=>{toggleCam();e.currentTarget.blur()});camLbl();
  addEventListener("keydown",e=>{if(e.code==="KeyV"&&!window.__gameOn&&!(e.target.closest&&e.target.closest("input,textarea")))toggleCam()});
  // picker
  const chars=$("chars"),start=$("start");
  // ---- username rules (3-16, a-z 0-9 _), small profanity + impersonation blocklists (ROT13-stored)
  const r13=t=>t.replace(/[a-z]/g,c=>String.fromCharCode((c.charCodeAt(0)-97+13)%26+97));
  const BAD=["shpx","funt","fuvg","ovgpu","phag","avtt","snt","ergneq","jubar","fyhg","encr","anmv","uvgyre","cnxv","xvxr","fcvp","puvax","genaal","qlxr","cebfgvghgr","chffl","nffubyr","pbpx","gjng","jnaxre","cravf","intvan"].map(r13);
  const BADC=["niger","niga","fagot"];
  const RES=["dev","devs","developer","admin","administrator","mod","mods","moderator","staff","team","owner","founder","ceo","official","support","system","bot","bvo","parce","elparce","fortyone","the41","host","sysop","gm","help"];
  const RESS=["admin","moderator","official","staff","support","fortyone","sysop","developer"];
  const leet=t=>t.toLowerCase().replace(/[01345$@!|7]/g,c=>({0:"o",1:"i",3:"e",4:"a",5:"s",$:"s","@":"a","!":"i","|":"i",7:"t"})[c]).replace(/_/g,"").replace(/(.)\1+/g,"$1");
  const leet2=t=>t.toLowerCase().replace(/[01345$@!|7]/g,c=>({0:"o",1:"l",3:"e",4:"a",5:"s",$:"s","@":"a","!":"i","|":"l",7:"t"})[c]).replace(/_/g,"").replace(/(.)\1+/g,"$1");
  function nameErr(v){v=(v||"").trim();if(!v)return"pick a name first.";if(v.length<3||v.length>16)return"3 to 16 characters.";if(!/^[A-Za-z0-9_]+$/.test(v))return"letters, numbers and _ only.";
    const n1=leet(v),n2=leet2(v),raw=v.toLowerCase().replace(/[^a-z]/g,"");
    const q1=v.toLowerCase().replace(/[01345$@!|7]/g,c=>({0:"o",1:"i",3:"e",4:"a",5:"s",$:"s","@":"a","!":"i","|":"i",7:"t"})[c]).replace(/_/g,""),q2=v.toLowerCase().replace(/[01345$@!|7]/g,c=>({0:"o",1:"l",3:"e",4:"a",5:"s",$:"s","@":"a","!":"i","|":"l",7:"t"})[c]).replace(/_/g,"");
    if(BAD.some(w=>q1.includes(w)||q2.includes(w))||BADC.some(w=>n1.includes(w)||n2.includes(w)))return"that name isn't allowed. try another.";
    const base=raw.replace(/(.)\1+/g,"$1");if(RES.includes(raw)||RES.includes(base)||RES.includes(n1)||RES.includes(n2)||RESS.some(w=>n1.includes(w)||n2.includes(w)||raw.includes(w)))return"that name is reserved. try another.";return""}
  window.__nameErr=nameErr;
  // ---- floating name tag + HUD chip
  const tagC=document.createElement("canvas");tagC.width=1024;tagC.height=256;const tagT=new T.CanvasTexture(tagC);tagT.colorSpace=T.SRGBColorSpace;tagT.anisotropy=4;
  const tag=new T.Sprite(new T.SpriteMaterial({map:tagT,transparent:!0,depthWrite:!1,fog:!1,opacity:.9}));tag.scale.set(.7,.175,1);tag.renderOrder=30;tag.visible=!1;scene.add(tag);
  function setName(n){st.name=n||"";const hn=$("hudName");if(hn){hn.textContent=st.name;hn.hidden=!st.name}
    const x=tagC.getContext("2d");x.clearRect(0,0,1024,256);if(st.name){x.font='500 72px "Space Grotesk","Helvetica Neue",Arial,sans-serif';x.textAlign="center";x.textBaseline="middle";const w=Math.min(980,x.measureText(st.name).width+76);x.fillStyle="rgba(14,8,22,.52)";x.beginPath();x.roundRect(512-w/2,58,w,140,70);x.fill();x.lineWidth=3;x.strokeStyle="rgba(246,211,107,.6)";x.stroke();x.fillStyle="rgba(255,247,230,.96)";x.fillText(st.name,512,130,w-56)}tagT.needsUpdate=!0}
  frameFns.push(()=>{const v=!!(st.name&&avatar&&avatar.visible&&st.cam==="third"&&!game);tag.visible=v;v&&tag.position.set(avatar.position.x,avatar.position.y+2.08,avatar.position.z)});
  setName(st.name);
  // ---- picker: thumbnails + live 3D preview
  const pv={r:null,sc:null,cam:null,cache:{},cur:null,key:null,rot:0,clk:new T.Clock(),pad:null};
  function pvInit(){const cv=$("pvC");if(!cv||pv.r)return;try{pv.r=new T.WebGLRenderer({canvas:cv,alpha:!0,antialias:!0,powerPreference:"low-power"})}catch(e){cv.style.display="none";return}
    pv.r.setPixelRatio(Math.min(devicePixelRatio||1,2));pv.r.setClearColor(0,0);pv.r.outputColorSpace=T.SRGBColorSpace;pv.sc=new T.Scene();pv.sc.add(new T.HemisphereLight(0xfff1d8,0x4a3a70,1.5));const d=new T.DirectionalLight(0xffe8c8,1.7);d.position.set(2,4,5);pv.sc.add(d);const rim=new T.DirectionalLight(0xa06bff,1.2);rim.position.set(-3,2,-4);pv.sc.add(rim);
    pv.cam=new T.PerspectiveCamera(28,1,.1,40);pv.cam.position.set(0,1.05,6.2);pv.cam.lookAt(0,.95,0);
    pv.pad=new T.Group();const pd=new T.Mesh(new T.CylinderGeometry(.85,.9,.08,40),new T.MeshPhongMaterial({color:0x1a0f26,shininess:60}));pd.position.y=-.04;const rg=new T.Mesh(new T.TorusGeometry(.88,.025,8,48),new T.MeshPhongMaterial({color:0xf6d36b,shininess:90,emissive:0x3a2a05}));rg.rotation.x=Math.PI/2;pv.pad.add(pd,rg);pv.sc.add(pv.pad);
    const loop=()=>{requestAnimationFrame(loop);if(start.hidden||document.hidden)return;const dt=Math.min(.05,pv.clk.getDelta());const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const dpr=Math.min(devicePixelRatio||1,2);if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){pv.r.setSize(w,h,!1);pv.cam.aspect=w/h;pv.cam.updateProjectionMatrix()}
      pv.rot+=dt*.55;if(pv.cur){pv.cur.g.rotation.y=pv.rot;pv.pad.rotation.y=pv.rot;pv.cur.mix&&pv.cur.mix.update(dt)}pv.r.render(pv.sc,pv.cam)};pv.clk.getDelta();loop()}
  function pvTint(){const c=pv.cur;if(!c||!c.tm)return;const t=TINTS.find(t=>t[0]===st.tint);t&&t[1]?c.tm.color.set(t[1]):c.tm.color.copy(c.tm.userData.c0)}
  async function pvShow(key){pvInit();if(!pv.r)return;pv.key=key;let e=pv.cache[key];if(!e){const g=await gl("/lobby/models/char-"+key+".glb").catch(()=>null);if(!g)return;e=pv.cache[key]=pv.cache[key]||(()=>{const m=g.scene;let big=null,bc=0;m.traverse(o=>{if(/pistol|gun|sword/i.test(o.name))o.visible=!1;if(o.isMesh){o.frustumCulled=!1;o.material.userData.c0=o.material.color.clone();const n=o.geometry.attributes.position.count;if(!SKIP.test(o.material.name)&&/body/i.test(o.name+" "+(o.parent&&o.parent.name))&&n>bc&&o.visible){bc=n;big=o.material}}});
        const wrap=new T.Group();wrap.add(m);m.updateMatrixWorld(!0);const bb=new T.Box3().setFromObject(m);const sc=1.95/((bb.max.y-bb.min.y)||1.8);m.scale.setScalar(sc);m.updateMatrixWorld(!0);const b2=new T.Box3().setFromObject(m);m.position.y-=b2.min.y;const mix=new T.AnimationMixer(m);const c=g.animations.find(a=>a.name==="Idle");c&&mix.clipAction(c).play();return{g:wrap,tm:big,mix}})()}
    if(pv.key!==key)return;if(pv.cur)pv.sc.remove(pv.cur.g);pv.cur=e;pv.sc.add(e.g);pvTint();const l=$("pvN");l&&(l.textContent=(CHARS.find(c=>c[0]===key)||[0,""])[1])}
  function updSel(){if(!chars)return;chars.querySelectorAll("[data-c]").forEach(b=>b.classList.toggle("sel",b.dataset.c===st.char));chars.querySelectorAll("[data-t]").forEach(b=>b.classList.toggle("sel",b.dataset.t===st.tint))}
  const unIn=()=>$("unIn");
  function renderPick(){if(!chars)return;
    chars.innerHTML='<div class="pickwrap"><div class="pv"><canvas id="pvC" aria-label="3D preview of your character"></canvas><div class="pvn" id="pvN"></div></div><div class="pc"><div class="cgrid">'+CHARS.map(([k,n])=>'<button data-c="'+k+'" aria-label="'+n+'"><img src="/lobby/thumbs/'+k+'.webp" alt="" width="44" height="76" loading="lazy" decoding="async"><span>'+n+'</span></button>').join("")+'</div><div class="tints"><span>41 tint</span>'+TINTS.map(([k,c])=>'<button data-t="'+k+'" title="'+k+'" aria-label="tint '+k+'" style="background:'+(c||"linear-gradient(135deg,#fff 45%,#999 55%)")+'"></button>').join("")+'</div></div></div><div class="unrow"><label for="unIn">your name</label><input id="unIn" type="text" maxlength="16" minlength="3" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="3-16 letters, numbers, _" value="'+(st.name||"")+'"><div class="unerr" id="unErr" role="alert"></div></div>';
    chars.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{st.char=b.dataset.c;saveS(st);updSel();pvShow(st.char);(st.cam==="third"||avatar)&&setChar()});
    chars.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{st.tint=b.dataset.t;saveS(st);updSel();pvTint();tintAvatar()});
    const u=unIn();["keydown","keyup","keypress"].forEach(ev=>u.addEventListener(ev,e=>{e.stopPropagation();if(ev==="keydown"&&e.key==="Enter"){e.preventDefault();$("enter").click()}}));
    u.addEventListener("input",()=>{const e=$("unErr");e.textContent=""});updSel();pvShow(st.char)}
  start&&start.addEventListener("click",e=>{if(!(e.target.closest&&e.target.closest("#enter")))return;const u=unIn(),v=(u&&u.value||"").trim(),er=nameErr(v);if(er){e.stopPropagation();e.preventDefault();const x=$("unErr");x&&(x.textContent=er);u&&u.focus();return}setName(v);saveS(st)},!0);
  renderPick();
  if(saved&&$("wb"))$("wb").textContent="welcome back. "+(st.pts||0)+" pts saved on this device.";
  $("enter").addEventListener("click",()=>{saveS(st);window.__gameOn=!!game;if(st.cam==="third")setChar()});
  $("charBtn")&&($("charBtn").onclick=e=>{e.currentTarget.blur();start.hidden=!1;{const u=$("unIn");u&&(u.value=st.name||"");const x=$("unErr");x&&(x.textContent="")}pvShow(st.char);window.__gameOn=!0;$("enter").textContent="back in"});
  $("resetBtn")&&($("resetBtn").onclick=e=>{e.currentTarget.blur();if(!confirm("reset your character, camera and points on this device?"))return;try{localStorage.removeItem(KEY)}catch(x){}Object.assign(st,{char:"male-casual",tint:"none",cam:"first",pts:0,name:""});setName("");L.setPts(0);lastPts=0;avatar&&(avatar.visible=!1);camLbl();updSel();{const u=$("unIn");u&&(u.value="")}start.hidden=!1;window.__gameOn=!0;$("enter").textContent="walk in";pvShow(st.char);toast("reset. fresh start. 😎")});
  import("/lobby/audio.js").then(m=>m.initAudio({frameFns,pl,getPts:L.getPts})).catch(e=>console.error("audio",e));
  import("/lobby/room.js").then(m=>m.init({T,L,scene,pl,X,P,tex,txt,frameFns,enterGame,leaveGame,leaveHooks,hud,cam,toast,ke,dealerKit:{src:dealer,skClone,DSC,clip,dl}})).catch(e=>console.error("room",e));
  window.__g41={openBJ,openSlots,st,setChar,toggleCam,FY};
}
