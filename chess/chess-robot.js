/* A chess game against a UR5e, drawn in the browser. A toy for this site, not a research project.
   The arm is solved every frame with damped least squares IK. Units are metres, z is up. */
{
const T=THREE, V=(x,y,z)=>new T.Vector3(x,y,z), Q=(w,x,y,z)=>new T.Quaternion(x,y,z,w).normalize();
const stage=document.getElementById('chess'), canvas=document.getElementById('board'), say=t=>document.getElementById('say').textContent=t;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- renderer, light ---------- */
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(30,1,.1,20); camera.up.set(0,0,1);
{ // a small photo studio, used only for reflections
  const s=new T.Scene(), box=(c,i,w,h,d,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);s.add(m)};
  box('#8d9094',1,10,10,10,0,0,0); box('#fff',7,5,5,.1,0,-1,4.8); box('#fff',5,.1,4,3,-4.8,-1,1.5); box('#fff',2.2,.1,3,4,4.8,0,1); box('#222',1,10,.1,1.4,0,-4.9,-.6);
  const p=new T.PMREMGenerator(renderer); scene.environment=p.fromScene(s,.03).texture;
}
const key=new T.DirectionalLight('#fff',2.3); key.position.set(-1.1,-1.3,2.4); key.castShadow=true;
key.shadow.mapSize.set(2048,2048); key.shadow.radius=7; key.shadow.bias=-.0004; key.shadow.normalBias=.004;
Object.assign(key.shadow.camera,{left:-1.5,right:1.5,top:1.3,bottom:-1.3,near:.5,far:5}); scene.add(key,key.target);
const std=(color,roughness=.5,metalness=0,o={})=>new T.MeshStandardMaterial({color,roughness,metalness,...o});
const mesh=(g,m)=>{const x=new T.Mesh(g,m);x.castShadow=x.receiveShadow=true;return x};

/* ---------- robot ---------- */
const raw=Uint8Array.from(atob(ROBOT_MESH.data),c=>c.charCodeAt(0)).buffer;
const mats={black:std('#17181a',.5),jointgray:std('#54585c',.42,.35),linkgray:std('#d9dbdc',.34,.25),urblue:std('#7fb0d2',.42),rblack:std('#1d1e20',.46,.2),rgray:std('#8b8f93',.35,.7)};
const part=n=>{const p=ROBOT_MESH.parts[n], a=new Uint16Array(raw,p.o,p.v*3), f=new Float32Array(p.v*3);
  for(let i=0;i<f.length;i++)f[i]=a[i]*p.s+p.lo[i%3];
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(f,3));
  g.setAttribute('normal',new T.BufferAttribute(new Int8Array(raw,p.o+p.v*6+p.i*2,p.v*3),3,true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(raw,p.o+p.v*6,p.i),1)); return mesh(g,mats[p.m])};
const BASE=V(0,.46,0), X=V(1,0,0), Y=V(0,1,0), Z=V(0,0,1);
const links=[ // fixed offset, joint axis, meshes (from the MuJoCo Menagerie model)
  {p:V(0,0,.163),q:Q(1,0,0,0),a:Z,m:['shoulder_0','shoulder_1','shoulder_2']},
  {p:V(0,.138,0),q:Q(1,0,1,0),a:Y,m:['upperarm_0','upperarm_1','upperarm_2','upperarm_3']},
  {p:V(0,-.131,.425),q:Q(1,0,0,0),a:Y,m:['forearm_0','forearm_1','forearm_2','forearm_3']},
  {p:V(0,0,.392),q:Q(1,0,1,0),a:Y,m:['wrist1_0','wrist1_1','wrist1_2']},
  {p:V(0,.127,0),q:Q(1,0,0,0),a:Z,m:['wrist2_0','wrist2_1','wrist2_2']},
  {p:V(0,0,.1),q:Q(1,0,0,0),a:Y,m:['wrist3']}];
const base=new T.Group(); base.position.copy(BASE); base.quaternion.copy(Q(0,0,0,-1)); base.add(part('base_0'),part('base_1')); scene.add(base);
let parent=base;
for(const l of links){const f=new T.Group(); f.position.copy(l.p); f.quaternion.copy(l.q); l.j=new T.Group(); l.j.add(...l.m.map(part)); f.add(l.j); parent.add(f); parent=l.j}
const PINCH=.1558, tool={p:V(0,.1,0),q:Q(-1,1,0,0)};
const hand=new T.Group(); hand.position.copy(tool.p); hand.quaternion.copy(tool.q); parent.add(hand);
const fingers=[];
{ const mount=part('base_mount'); mount.position.z=.007; const b=new T.Group(); b.position.z=.0108; b.quaternion.copy(Q(1,0,0,-1)); b.add(part('base')); hand.add(mount,b);
  for(const s of [1,-1]){const at=(o,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);o.add(g);return g}, side=new T.Group(); if(s<0)side.rotation.z=Math.PI; b.add(side);
    const d=at(side,0,.0306,.0549); d.add(part('driver')); const c=at(d,0,.0315,-.0041); c.add(part('coupler'));
    const k=at(side,0,.0132,.0609); k.add(part('spring_link')); const pv=at(k,0,.055-.018,.0375+.0065), fo=at(pv,0,.018,-.0065); fo.add(part('follower'));
    const pad=at(fo,0,-.0189,.01352); pad.add(part('pad'),part('silicone_pad')); fingers.push(d,c,k,pv)}
}
let width=.085; const setGrip=w=>{width=w;const a=.8*(1-w/.085);fingers.forEach((g,i)=>g.rotation.x=[a,-a,a,-a][i%4])};

/* ---------- inverse kinematics ---------- */
const ident=V(1,1,1), chain=q=>{const M=new T.Matrix4().compose(BASE,Q(0,0,0,-1),ident), t=new T.Matrix4(), js=[];
  links.forEach((l,i)=>{M.multiply(t.compose(l.p,l.q,ident)); js.push({o:new T.Vector3().setFromMatrixPosition(M),a:l.a.clone().transformDirection(M)}); M.multiply(t.makeRotationAxis(l.a,q[i]))});
  if(chain.elbow!==undefined)chain.elbow=js[2].o.z; M.multiply(t.compose(tool.p,tool.q,ident)).multiply(t.makeTranslation(0,0,PINCH));
  return {js,p:new T.Vector3().setFromMatrixPosition(M),q:new T.Quaternion().setFromRotationMatrix(M)}};
chain.elbow=0;
const solve6=(A,b)=>{for(let i=0;i<6;i++){let p=i;for(let r=i+1;r<6;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];
  for(let r=i+1;r<6;r++){const f=A[r][i]/A[i][i];for(let c=i;c<6;c++)A[r][c]-=f*A[i][c];b[r]-=f*b[i]}}
  const x=[];for(let i=5;i>=0;i--){let s=b[i];for(let c=i+1;c<6;c++)s-=A[i][c]*x[c];x[i]=s/A[i][i]}return x};
function ik(q,tp,tq,n){let err=0;
  for(let k=0;k<n;k++){const f=chain(q), e=tp.clone().sub(f.p), d=tq.clone().multiply(f.q.clone().invert()); if(d.w<0)d.set(-d.x,-d.y,-d.z,-d.w);
    const s=Math.hypot(d.x,d.y,d.z), a=2*Math.atan2(s,d.w), r=s>1e-9?V(d.x,d.y,d.z).multiplyScalar(a/s):V(0,0,0);
    err=e.length()+.2*r.length(); if(err<1e-5)break;
    const E=[e.x,e.y,e.z,r.x*.3,r.y*.3,r.z*.3], J=f.js.map(j=>{const c=j.a.clone().cross(f.p.clone().sub(j.o));return[c.x,c.y,c.z,j.a.x*.3,j.a.y*.3,j.a.z*.3]});
    const A=[...Array(6)].map((_,i)=>[...Array(6)].map((_,c)=>J.reduce((s,j)=>s+j[i]*j[c],0)+(i===c?4e-4:0)));
    const y=solve6(A,E); J.forEach((j,i)=>{const dq=j.reduce((s,v,c)=>s+v*y[c],0); q[i]+=Math.max(-.25,Math.min(.25,dq))})}
  return err}
const DOWN=new T.Quaternion().setFromAxisAngle(X,Math.PI);
const orient=(yaw,tilt,roll=0)=>new T.Quaternion().setFromAxisAngle(Z,yaw).multiply(new T.Quaternion().setFromAxisAngle(X,tilt)).multiply(new T.Quaternion().setFromAxisAngle(Y,roll)).multiply(DOWN);

/* ---------- the projects, as simplified models ---------- */
const rr=(w,h,r)=>{const s=new T.Shape(),x=w/2-r,y=h/2-r;s.absarc(x,-y,r,-Math.PI/2,0);s.absarc(x,y,r,0,Math.PI/2);s.absarc(-x,y,r,Math.PI/2,Math.PI);s.absarc(-x,-y,r,Math.PI,1.5*Math.PI);return s};
const ext=(s,d,b=.001)=>new T.ExtrudeGeometry(s,{depth:d-2*b,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:20}).translate(0,0,b);
const cyl=(a,b,h,n=48)=>new T.CylinderGeometry(a,b,h,n).rotateX(Math.PI/2).translate(0,0,h/2);
const put=(g,o,x=0,y=0,z=0)=>{o.position.set(x,y,z);g.add(o);return o};

/* ---------- board and pieces ---------- */
const S=.057, K=.9, FILES='abcdefgh', xy=sq=>V((3.5-FILES.indexOf(sq[0]))*S,(3.5-(sq[1]-1))*S,0); // black sits near the viewer
const board=new T.Group(); scene.add(board);
{ const light=std('#a9afb3',.8,0,{envMapIntensity:.5}), dark=std('#55606a',.8,0,{envMapIntensity:.5}), frame=mesh(ext(rr(8*S+.036,8*S+.036,.012),.026,.002),std('#26292c',.55)); frame.position.z=-.028; board.add(frame);
  const g=new T.BoxGeometry(S,S,.004).translate(0,0,-.002); for(const f of FILES)for(let r=1;r<9;r++){const m=mesh(g,(FILES.indexOf(f)+r)%2?dark:light);m.castShadow=false;m.position.copy(xy(f+r));m.userData.sq=f+r;board.add(m)}
  const floor=new T.Mesh(new T.PlaneGeometry(8,6),new T.ShadowMaterial({opacity:.15})); floor.position.z=-.028; floor.receiveShadow=true; scene.add(floor);
  const pad=mesh(cyl(.1,.1,.027,72),std('#dfe1e2',.5)); pad.position.set(BASE.x,BASE.y,-.028); scene.add(pad)}
const lathe=p=>new T.LatheGeometry(p.map(a=>new T.Vector2(...a)),56).rotateX(Math.PI/2);
const foot=[[0,0],[.0195,0],[.0205,.002],[.0205,.006],[.018,.009],[.0155,.0105]];
const ball=(r,z)=>[...Array(13)].map((_,i)=>{const a=-1.15+i*(1.15+Math.PI/2)/12;return[Math.max(0,r*Math.cos(a)),z+r*Math.sin(a)]});
const kinds={p:{h:.047,w:.02,g:()=>[lathe([...foot,[.009,.018],[.007,.028],[.012,.030],[.012,.0315],...ball(.0098,.0375)])]},
  r:{h:.055,w:.028,g:()=>[lathe([...foot,[.0115,.018],[.0105,.038],[.0145,.041],[.0145,.0535],[.0135,.055],[.0095,.055],[.0095,.049],[0,.049]])]},
  b:{h:.07,w:.02,g:()=>[lathe([...foot,[.009,.022],[.0068,.040],[.012,.0425],[.012,.044],[.0075,.046],[.0105,.053],[.0088,.061],[.0035,.067],[.0032,.0685],[0,.070]])]},
  q:{h:.081,w:.024,g:()=>[lathe([...foot,[.0105,.022],[.0075,.048],[.013,.051],[.013,.053],[.0085,.055],[.0125,.073],[.0095,.074],[.0055,.0765],[.003,.081],[0,.081]])]},
  k:{h:.092,w:.024,g:()=>[lathe([...foot,[.011,.022],[.008,.052],[.0135,.055],[.0135,.057],[.009,.059],[.0122,.075],[.0095,.078],[0,.079]]),new T.BoxGeometry(.0042,.0042,.015).translate(0,0,.0855),new T.BoxGeometry(.0115,.0042,.0042).translate(0,0,.087)]},
  n:{h:.061,w:.024,g:()=>{const s=new T.Shape([[-.013,.010],[.012,.010],[.0085,.024],[.0165,.0335],[.019,.0405],[.0125,.0445],[.0065,.0535],[.0025,.061],[-.0015,.054],[-.0095,.047],[-.0145,.034]].map(p=>new T.Vector2(...p)));return[lathe([...foot,[.013,.012],[0,.012]]),new T.ExtrudeGeometry(s,{depth:.009,bevelSize:.0014,bevelThickness:.002,bevelSegments:3}).translate(0,0,-.0045).rotateX(Math.PI/2)]}}};
const geo=Object.fromEntries(Object.entries(kinds).map(([k,v])=>[k,v.g().map(g=>g.scale(K,K,K))])); for(const v of Object.values(kinds)){v.h*=K;v.w*=K} const paint={w:std('#efece3',.45,0,{envMapIntensity:.8}),b:std('#1e3fd0',.42)};
let men=[]; const at=sq=>men.find(m=>m.sq===sq);
const setKind=(m,k)=>{m.kind=k;m.g.clear();geo[k].forEach(g=>m.g.add(mesh(g,paint[m.color])))};
const game=new Chess();
const lay=()=>{men.forEach(m=>scene.remove(m.g));men=[];for(const f of FILES)for(let r=1;r<9;r++){const p=game.get(f+r);if(p){const m={sq:f+r,color:p.color,g:new T.Group()};setKind(m,p.type);if(p.type==='n')m.g.rotation.z=p.color==='w'?.5:Math.PI-.5;m.g.position.copy(xy(m.sq));scene.add(m.g);men.push(m)}}out.w=out.b=0};
const out={w:0,b:0}, aside=c=>{const i=out[c]++, side=c==='b'?1:-1;return V(side*(4*S+.05+Math.floor(i/8)*.043),(3.7-i%8)*.045,-.026)};
const spot=(c,o)=>{const m=new T.Mesh(new T.PlaneGeometry(S,S),new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false}));m.position.z=.0006;m.visible=false;scene.add(m);return m};
const marks={from:spot('#1e3fd0',.2),to:spot('#1e3fd0',.32),sel:spot('#1e3fd0',.5)}, dots=[...Array(28)].map(()=>{const m=new T.Mesh(new T.CircleGeometry(.009,28),new T.MeshBasicMaterial({color:'#1e3fd0',transparent:true,opacity:.75}));m.position.z=.001;m.visible=false;scene.add(m);return m});
const mark=(m,sq)=>{m.visible=!!sq;if(sq){const p=xy(sq);m.position.x=p.x;m.position.y=p.y}};

/* ---------- motion ---------- */
const pose={p:V(-.1,.12,.27),yaw:0}, ease=t=>t*t*t*(t*(6*t-15)+10); let dt=0, held=null, hover=null, reset=false, mine=null, mouse={x:0};
function* over(s,f){if(still){f(1);return}let t=0;while(t<s){t+=dt;f(ease(Math.min(1,t/s)));yield}}
function* go(to,s,arc=0){const a=pose.p.clone();yield* over(s,u=>{pose.p.lerpVectors(a,to,u);pose.p.z+=arc*Math.sin(Math.PI*u)})}
function* pinch(w,s){const a=width;yield* over(s,u=>setGrip(a+(w-a)*u))}
const top=(m,p,h=0)=>V(p.x,p.y,p.z+kinds[m.kind].h-.011+h);
function* carry(m,to){const w=kinds[m.kind].w, a=m.g.position.clone(), far=Math.hypot(pose.p.x-a.x,pose.p.y-a.y);
  yield* pinch(w+.02,.12); yield* go(top(m,a,.1),.45+far*1.1); yield* go(top(m,a),.38); yield* pinch(w,.16); held=m;
  const up=top(m,a,.1), over2=top(m,to,.1); yield* go(up,.3); yield* go(over2,.45+up.distanceTo(over2)*1.1); yield* go(top(m,to),.38); held=null; m.g.position.copy(to); yield* pinch(w+.02,.14); yield* go(top(m,to,.1),.28)}
function* slide(m,to,h=.05){const a=m.g.position.clone();yield* over(.42,u=>{m.g.position.lerpVectors(a,to,u);m.g.position.z+=h*Math.sin(Math.PI*u)})}
function* play(mv,robot){ // mv: a verbose chess.js move, not made yet
  const move=robot?carry:slide, m=at(mv.from), hitSq=mv.flags.includes('e')?mv.to[0]+mv.from[1]:mv.to, dead=/[ce]/.test(mv.flags)?at(hitSq):null;
  if(dead){dead.sq=null;yield* move(dead,aside(dead.color))}
  m.sq=null; yield* move(m,xy(mv.to)); m.sq=mv.to; if(mv.promotion)setKind(m,mv.promotion);
  if(/[kq]/.test(mv.flags)){const k=mv.flags.includes('k'),r=at((k?'h':'a')+mv.from[1]),t=(k?'f':'d')+mv.from[1];yield* move(r,xy(t));r.sq=t}
  game.move(mv); mark(marks.from,mv.from); mark(marks.to,mv.to)}

/* ---------- the opponent: a learned player, Stockfish, or (if neither loads) a search two moves deep ---------- */
const val={p:1,n:3,b:3.1,r:5,q:9,k:0}, centre=sq=>.05*(3.5-Math.max(Math.abs(FILES.indexOf(sq[0])-3.5),Math.abs(sq[1]-4.5)));
const gain=m=>(m.captured?val[m.captured]:0)+(m.promotion?8:0)+(m.piece==='k'?-.1:m.piece==='q'?.3:1)*(centre(m.to)-centre(m.from))+(/[kq]/.test(m.flags)?.5:0)+(m.piece==='n'||m.piece==='b'?(m.from[1]==='1'||m.from[1]==='8'?.12:0):0);
function* think(){if(window.robotMind){if(!still)yield* over(.5,()=>{});return LikeYou.pick(window.robotMind,game)} const all=game.moves({verbose:true}); if(game.history().length===0){const first=['e4','d4','c4','Nf3'][Math.random()*4|0];return all.find(m=>m.san===first)}
  if(window.Fish&&Fish.ok){Fish.ask(game.fen());const t0=performance.now();while(!Fish.move&&Fish.ok&&performance.now()-t0<8000)yield; const m=Fish.move&&all.find(m=>m.from+m.to+(m.promotion||'')===Fish.move);if(m){dispatchEvent(new CustomEvent('engine',{detail:true}));return m}}
  dispatchEvent(new CustomEvent('engine',{detail:false}));
  let best=null; for(const m of all){game.move(m); let v=gain(m)+Math.random()*.06; const re=game.moves({verbose:true});
      if(!re.length)v=game.in_check()?1e3:0; else{let worst=-1e9;for(const r of re){let w=gain(r); if(r.san.includes('#'))w=500; else if(r.captured&&w>.5){game.move(r);if(game.moves({verbose:true}).some(b=>b.to===r.to))w-=val[r.piece];game.undo()} if(w>worst)worst=w} v-=worst}
      game.undo(); if(!best||v>best.v)best={v,m}; if(!still)yield} return best.m}

/* ---------- the game ---------- */
const status=()=>{const w=game.turn()==='w'; if(game.in_checkmate())return w?'Checkmate. You beat the robot.':'Checkmate. The robot wins.'; if(game.game_over())return 'Draw.'; return w?'The robot is thinking':(game.in_check()?'Check! Your move, you play blue.':'Your move, you play blue.')};
let sel=null; const select=sq=>{sel=sq;mark(marks.sel,sq);const to=sq?[...new Set(game.moves({square:sq,verbose:true}).map(m=>m.to))]:[];dots.forEach((d,i)=>mark(d,to[i]))};
const tryMove=mv=>{if(!mv||mine||game.turn()!=='b'||game.game_over())return false;mine=mv;select(null);return true};
function* run(){for(;;){
  if(reset){reset=false;held=null;game.reset();lay();mark(marks.from);mark(marks.to);select(null)}
  if(game.game_over()){say(status());yield* rest();continue}
  if(game.turn()==='w'){say(status());const m=yield* think();yield* play(m,true);say(status())}
  else if(mine){yield* play(mine,false);mine=null}
  else yield* rest()}}
function* rest(){const t=V(hover?Math.max(-.2,Math.min(.2,xy(hover).x)):0,.14,.27);pose.p.lerp(t,Math.min(1,dt*2.2));setGrip(width+(.05-width)*Math.min(1,dt*3));yield}
const ray=new T.Raycaster(), pickSq=e=>{const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);
  const ok=sel?game.moves({square:sel,verbose:true}).map(m=>m.to):[]; let first=null;
  for(const h of ray.intersectObjects([...men.filter(m=>m.sq).map(m=>m.g),board],true)){const m=men.find(m=>m.g===h.object.parent), sq=h.object.userData.sq||(m&&m.sq); if(!sq)continue; if(ok.includes(sq))return sq; first??=sq}
  return first};
canvas.addEventListener('pointermove',e=>{hover=pickSq(e);const p=hover&&at(hover);canvas.style.cursor=game.turn()==='b'&&((p&&p.color==='b')||sel)?'pointer':''});
canvas.addEventListener('pointerleave',()=>hover=null);
canvas.addEventListener('click',e=>{if(game.turn()!=='b'||mine)return;const sq=pickSq(e);if(!sq)return select(null);if(sel){const m=game.moves({square:sel,verbose:true}).find(m=>m.to===sq&&(!m.promotion||m.promotion==='q'));if(tryMove(m)){wake();return}}const p=at(sq);select(p&&p.color==='b'?sq:null);if(still)draw()});
document.getElementById('again').addEventListener('click',()=>{reset=true;mine=null;prog=run();held=null;wake()});
document.getElementById('type').addEventListener('submit',e=>{e.preventDefault();const f=e.target.elements.move, v=f.value.trim(), m=game.moves({verbose:true}).find(m=>m.san.replace(/[+#]/,'').toLowerCase()===v.toLowerCase()||m.from+m.to===v.toLowerCase());if(tryMove(m)){f.value='';wake()}else say(game.turn()==='b'?'That move is not possible. Try '+game.moves().slice(0,2).join(' or ')+'.':'Wait for the robot.')});

/* ---------- frame ---------- */
const q=[0,0,0,0,0,0];
const settle=()=>{let best=null;for(const pan of[-2.4,-1.2,0,1.2,2.4])for(const w of[-1.57,1.57]){const s=[pan,-1.3,1.7,-1.9,w,0],e=ik(s,pose.p,orient(0,0),260);chain(s);const c=e*50-chain.elbow+.03*Math.abs(s[5]);if(!best||c<best.c)best={c,s}}best.s.forEach((v,i)=>q[i]=v)};
let W=0,H=0;
const size=()=>{W=canvas.clientWidth;H=canvas.clientHeight;if(!W)return;renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix();const d=Math.max(1.42,.78/(2*Math.tan(Math.PI/12)*W/H)), look=V(0,.1,.105);camera.position.set(0,look.y-d*.72,look.z+d*.69);camera.lookAt(look)};
function draw(){ik(q,pose.p,orient(0,0),8);links.forEach((l,i)=>l.j.quaternion.setFromAxisAngle(l.a,q[i]));if(held){const f=chain(q);held.g.position.copy(f.p).add(V(0,0,-(kinds[held.kind].h-.011)))}if(!window.__skip)renderer.render(scene,camera)}
setGrip(.05); lay(); size(); settle(); let prog=run(), last=0, on=false; draw(); stage.classList.add('ready');
const tick=n=>{if(!on)return;requestAnimationFrame(tick);dt=Math.min(.05,(n-last)/1000);last=n;prog.next();draw()};
function wake(){if(still){dt=1;for(let i=0;i<8;i++)prog.next();draw();if(game.turn()==='w'&&!game.game_over())setTimeout(wake,150)}}
if(still)wake(); else if(!window.__manual)new IntersectionObserver(([e])=>{const was=on;on=e.isIntersecting;if(on&&!was)requestAnimationFrame(n=>{last=n;tick(n)})}).observe(canvas);
new ResizeObserver(()=>{if(canvas.clientWidth&&(canvas.clientWidth!==W||canvas.clientHeight!==H)){size();draw()}}).observe(canvas);
window.__chess={game,get started(){return !reset&&!game.game_over()&&(!!mine||game.history().length>1)},q,men:()=>men,pose,tryMove,get err(){return chain(q).p.distanceTo(pose.p)},step(n,s=1/30){let e=0;for(let i=0;i<n;i++){dt=s;window.__skip=i<n-1;prog.next();draw();e=Math.max(e,this.err)}window.__skip=false;return e}};
}
