// JHOOMKA slot simulator. Plays the game spin by spin from config.json (does not use the RTP formulas).
// Usage: node simulate.mjs [config.json] [spins per free-spin choice, in millions] [out.json] [seed]
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {readFileSync,writeFileSync} from 'node:fs';import os from 'node:os';
function rng(seed){let a=seed>>>0,b=0x9e3779b9^seed,c=0x243f6a88,d=1;const f=()=>{ // sfc32
  const t=(((a+b)|0)+d)|0;d=(d+1)|0;a=b^(b>>>9);b=(c+(c<<3))|0;c=(c<<21)|(c>>>11);c=(c+t)|0;return t>>>0};for(let i=0;i<20;i++)f();return n=>Math.floor(f()/4294967296*n)}
function game(cfg,seed){
  const R=rng(seed),P=cfg.paySymbols,id=Object.fromEntries(P.map((s,i)=>[s,i]));id.WILD=20;id.SCAT=21;
  const pays=P.map(s=>cfg.paytable_x_line_bet[s]),enc=S=>S.map(r=>Int8Array.from(r,s=>id[s])),B=enc(cfg.strips_base),F=enc(cfg.strips_free);
  const lines=cfg.paylines.map(l=>l.map(x=>x-1)),sp=[0,0,0,0,0,0,0].map((_,i)=>cfg.scatter_pays_x_total_bet[i]||0),g=new Int8Array(30);
  const o={sc:0,line:0,scat:0};
  const spin=S=>{let sc=0;for(let r=0;r<6;r++){const st=S[r],n=st.length,k=R(n);for(let y=0;y<5;y++){const v=st[(k+y)%n];g[r*5+y]=v;if(v===21)sc++}}
    let w=0;for(const l of lines){const s=g[l[0]];if(s>=20)continue;let n=1;while(n<6){const v=g[n*5+l[n]];if(v!==s&&v!==20)break;n++}if(n>=3)w+=pays[s][n-3]}
    o.sc=sc;o.line=w/lines.length;o.scat=sp[sc]};
  const r={};const play=path=>{spin(B);r.line=o.line;r.scat=o.scat;r.trig=o.sc>=3;r.feat=0;r.fs=0;
    if(r.trig){let left=path.spins;while(left-->0){spin(F);r.fs++;r.feat+=(o.line+o.scat)*path.multiplier;if(o.sc>=3)left+=cfg.retrigger_spins}}
    r.raw=r.line+r.scat+r.feat;r.win=Math.min(r.raw,cfg.max_win_x_total_bet);return r};
  return play}
export const EDGES=[0,1,5,15,30,60,250,1000]; // win-tier lower bounds, x total bet
if(!isMainThread){const {cfg,seed,n,path,bank}=workerData,play=game(cfg,seed),p=cfg.free_spin_paths[path];
  const s={path,n,line:0,scat:0,feat:0,win:0,sq:0,hit:0,trig:0,fs:0,max:0,capped:0,featsq:0,tiers:EDGES.map(()=>0)};
  for(let i=0;i<n;i++){const r=play(p),w=r.win;s.line+=r.line;s.scat+=r.scat;s.feat+=r.feat;s.win+=w;s.sq+=w*w;if(r.raw>w)s.capped++;if(w>s.max)s.max=w;
    if(r.trig){s.trig++;s.fs+=r.fs;s.featsq+=r.feat*r.feat}if(w>0){s.hit++;let t=EDGES.length-1;while(t>0&&w<EDGES[t])t--;s.tiers[t]++}}
  // sessions: start with N bets, flat betting, count players still able to bet
  s.bank=[];const CP=[100,250,500,1000];for(const start of [50,100,200,400]){const alive=CP.map(()=>0);for(let j=0;j<bank;j++){let b=start,k=0;for(let i=1;i<=1000;i++){if(b<1)break;b+=play(p).win-1;if(i===CP[k]){if(b>=1)alive[k]++;k++}}}s.bank.push({start,sessions:bank,alive})}
  parentPort.postMessage(s)}
else{const cf=process.argv[2]||'config.json',M=+(process.argv[3]||20),cfg=JSON.parse(readFileSync(cf)),T=Math.max(1,os.cpus().length-3),jobs=[];
  const per=Math.ceil(T/3);for(let p=0;p<3;p++)for(let k=0;k<per;k++)jobs.push({cfg,path:p,n:Math.round(M*1e6/per),seed:(+process.argv[5]||20270101)+p*1000+k,bank:Math.ceil(6000/per)});
  const res=await Promise.all(jobs.map(w=>new Promise((ok,no)=>new Worker(new URL(import.meta.url),{workerData:w}).on('message',ok).on('error',no))));
  const sum=L=>{const a={};for(const k of ['n','line','scat','feat','win','sq','hit','trig','fs','capped','featsq'])a[k]=L.reduce((t,x)=>t+x[k],0);a.max=Math.max(...L.map(x=>x.max));
    const n=a.n,sd=Math.sqrt(a.sq/n-(a.win/n)**2);return{spins:n,rtp:a.win/n,stderr:sd/Math.sqrt(n),sd,rtp_line:a.line/n,rtp_scatter:a.scat/n,rtp_feature:a.feat/n,hit:a.hit/n,trigger_1_in:n/a.trig,avg_feature_x:a.feat/a.trig,feature_sd:Math.sqrt(a.featsq/a.trig-(a.feat/a.trig)**2),avg_free_spins:a.fs/a.trig,max:a.max,capped:a.capped,
      tiers:EDGES.map((e,i)=>({from:e,prob:L.reduce((t,x)=>t+x.tiers[i],0)/n})),bank:L[0].bank.map((b,i)=>({start:b.start,sessions:L.reduce((t,x)=>t+x.bank[i].sessions,0),alive:[0,1,2,3].map(k=>L.reduce((t,x)=>t+x.bank[i].alive[k],0)/L.reduce((t,x)=>t+x.bank[i].sessions,0))}))}};
  const out={all:sum(res),paths:cfg.free_spin_paths.map((p,i)=>({...p,...sum(res.filter(r=>r.path===i))}))};
  if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify(out,null,1));console.log(JSON.stringify(out))}
