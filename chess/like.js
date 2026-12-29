/* Learns to choose moves like one chess.com player, from their public games, inside the browser.
   Imitation learning at its smallest: a book of positions they have already met, and for
   everything else a softmax over a few features of each legal move, fitted to what they played. */
window.LikeYou=(()=>{
const VAL={p:1,n:3,b:3,r:5,q:9,k:12}, NF=22, F='abcdefgh', pause=()=>new Promise(r=>setTimeout(r));
const key=fen=>fen.split(' ').slice(0,3).join(' ');
const grid=fen=>{const g=Array(64).fill(null);let i=0;for(const c of fen.split(' ')[0]){if(c==='/')continue;if(c>'0'&&c<'9'){i+=+c;continue}g[i++]={t:c.toLowerCase(),w:c<'a'}}return g};
const idx=sq=>(8-sq[1])*8+F.indexOf(sq[0]);
const N=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]], D=[[1,1],[1,-1],[-1,1],[-1,-1]], R=[[1,0],[-1,0],[0,1],[0,-1]];
// value of the cheapest piece of one side that attacks square s, or 0; the piece on "skip" is taken off the board
const hit=(g,s,w,skip)=>{const x=s%8,y=s>>3;let best=0;const at=(a,b)=>a<0||b<0||a>7||b>7?undefined:(b*8+a===skip?null:g[b*8+a]);const see=v=>{if(!best||v<best)best=v};
  for(const dx of[-1,1]){const p=at(x+dx,y+(w?1:-1));if(p&&p.w===w&&p.t==='p')see(1)} for(const[a,b]of N){const p=at(x+a,y+b);if(p&&p.w===w&&p.t==='n')see(3)}
  for(const[set,kinds]of[[D,'bq'],[R,'rq']])for(const[a,b]of set)for(let k=1;k<8;k++){const p=at(x+a*k,y+b*k);if(p===undefined)break;if(!p)continue;if(p.w===w&&(kinds.includes(p.t)||(k===1&&p.t==='k')))see(VAL[p.t]);break} return best};
const centre=s=>3.5-Math.max(Math.abs(s%8-3.5),Math.abs((s>>3)-3.5));
function features(fen,moves,last){const g=grid(fen), w=fen.split(' ')[1]==='w', early=+fen.split(' ')[5]<10;
  return moves.map(m=>{const f=new Float32Array(NF), a=idx(m.from), b=idx(m.to), own=VAL[m.piece], foe=hit(g,b,!w,a), ally=hit(g,b,w,a), now=hit(g,a,!w), kept=hit(g,a,w,a), cap=m.captured?VAL[m.captured]:0;
    const lost=foe&&(!ally||foe<own)?own:0; if(cap){f[0]=cap/9;f[1]=(cap-(foe?own:0))/9;f[2]=last===m.to?1:0;f[21]=1} else f[3]=-lost/9;
    if(now&&(!kept||now<own))f[4]=(own-lost)/9; f[5]=/\+/.test(m.san)?1:0; f[6]=/#/.test(m.san)?1:0; f[7]=/[kq]/.test(m.flags)?1:0; f[8]=m.promotion?(m.promotion==='q'?1:-1):0;
    f[9]=(centre(b)-centre(a))/3; f[10]=((a>>3)-(b>>3))*(w?1:-1)/4; f[11+'pnbrqk'.indexOf(m.piece)]=1; if(early&&m.piece!=='p'&&m.piece!=='k')f[17+'nbrq'.indexOf(m.piece)]=1; return f})}
const soft=(X,w)=>{let mx=-1e9;const s=X.map(f=>{let v=0;for(let i=0;i<NF;i++)v+=f[i]*w[i];if(v>mx)mx=v;return v});let t=0;const p=s.map(v=>{const e=Math.exp(v-mx);t+=e;return e});return p.map(v=>v/t)};
const sans=pgn=>pgn.replace(/^\[.*\]\s*$/gm,'').replace(/\{[^}]*\}|\([^)]*\)|\$\d+/g,' ').replace(/\d+\.(\.\.)?/g,' ').split(/\s+/).filter(t=>t&&!/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t));

async function fit(games,user,say=()=>{},{full=110,open=16}={}){ // games: chess.com game objects, newest first
  const book=new Map(), train=[], test=[], me=user.toLowerCase(); let t0=performance.now(), used=0, seen=0, right=0;
  for(let i=0;i<games.length;i++){const G=games[i], white=G.white.username.toLowerCase()===me, c=new Chess(), list=sans(G.pgn), held=i<full&&i%8===3; let last=null; used++;
    for(let k=0;k<list.length&&(i<full||k<open);k++){const mine=(k%2===0)===white, fen=mine?c.fen():null, legal=mine&&i<full&&k>5?c.moves({verbose:true}):null, m=c.move(list[k],{sloppy:true}); if(!m)break;
      if(mine){const id=key(fen); if(!held&&k<30){const e=book.get(id)||{};e[m.san]=(e[m.san]||0)+1;book.set(id,e)}
        if(legal&&legal.length>1){const y=legal.findIndex(x=>x.san===m.san);if(y>=0)(held?test:train).push({X:features(fen,legal,last),y,id,ss:held?legal.map(x=>x.san):0})}} last=m.to;
      if(performance.now()-t0>14){await pause();t0=performance.now()}} say('Reading game '+(i+1)+' of '+games.length)}
  const w=new Float32Array(NF), m1=new Float32Array(NF), m2=new Float32Array(NF); let step=0;
  for(let ep=0;ep<8;ep++){for(let i=train.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[train[i],train[j]]=[train[j],train[i]]}
    for(let b=0;b<train.length;b+=32){const g=new Float32Array(NF), part=train.slice(b,b+32); for(const{X,y}of part){const p=soft(X,w);for(let i=0;i<NF;i++){let e=0;for(let k=0;k<X.length;k++)e+=p[k]*X[k][i];g[i]+=(X[y][i]-e)/part.length}}
      step++;for(let i=0;i<NF;i++){const q=g[i]-w[i]*2e-4;m1[i]=.9*m1[i]+.1*q;m2[i]=.99*m2[i]+.01*q*q;w[i]+=.04*(m1[i]/(1-.9**step))/(Math.sqrt(m2[i]/(1-.99**step))+1e-6)}
      if(performance.now()-t0>14){await pause();t0=performance.now()}} say('Learning, pass '+(ep+1)+' of 8')}
  let chance=0; for(const{X,y,id,ss}of test){const e=book.get(id); let k; if(e){const best=Object.entries(e).sort((a,b)=>b[1]-a[1])[0][0];k=ss.indexOf(best)} if(k===undefined||k<0){const p=soft(X,w);k=p.indexOf(Math.max(...p))} seen++;if(k===y)right++;chance+=1/X.length}
  return {w:[...w],book,games:used,positions:train.length,tested:seen,right,accuracy:seen?right/seen:0,chance:seen?chance/seen:0}}

const pick=(model,game)=>{const legal=game.moves({verbose:true}), e=model.book.get(key(game.fen())); 
  if(e){const list=Object.entries(e).filter(([s])=>legal.some(m=>m.san===s)), t=list.reduce((s,x)=>s+x[1],0);let r=Math.random()*t;for(const[s,n]of list)if((r-=n)<=0)return legal.find(m=>m.san===s)}
  const h=game.history({verbose:true}), p=soft(features(game.fen(),legal,h.length?h[h.length-1].to:null),model.w).map(v=>v**1.6), t=p.reduce((a,b)=>a+b,0); let r=Math.random()*t; for(let i=0;i<p.length;i++)if((r-=p[i])<=0)return legal[i]; return legal[0]};

async function download(user,say=()=>{},want=260){const api='https://api.chess.com/pub/player/'+encodeURIComponent(user.toLowerCase())+'/games/archives', get=u=>fetch(u,{signal:AbortSignal.timeout?.(20000)}), r=await get(api); if(r.status===404)throw new Error('missing'); if(!r.ok)throw new Error('busy');
  const list=(await r.json()).archives.reverse(), out=[]; for(let i=0;i<list.length&&i<18&&out.length<want;i++){say('Downloading games: '+out.length);const q=await get(list[i]);if(!q.ok){if(out.length<15)throw new Error('busy');break}out.push(...(await q.json()).games.filter(g=>g.rules==='chess'&&g.pgn&&g.initial_setup!==undefined?!g.initial_setup||g.initial_setup.startsWith('rnbqkbnr/pppppppp'):g.rules==='chess'&&g.pgn).reverse())}
  return out.slice(0,want)}
return {download,fit,pick,features,soft}})();
