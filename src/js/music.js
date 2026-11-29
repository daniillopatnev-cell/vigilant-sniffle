/* =====================================================================
   ПРОИГРЫВАТЕЛЬ
   Каждый фрагмент один раз просчитывается собственным синтезатором
   в фоновом потоке, а дальше играет как обычная запись: без рывков,
   с паузой, перемоткой, переходом к следующему фрагменту и мини-плеером.
   ===================================================================== */
Object.assign(T.ru,{recReal:"запись",listenNoteRec:"Где есть пометка «запись» — настоящее исполнение со свободной лицензией с Wikimedia Commons; остальное сыграно в браузере по нотам.",trPrev:"Предыдущий фрагмент",trNext:"Следующий фрагмент",volume:"Громкость",seekLbl:"Перемотка",closePlayer:"Закрыть плеер",
  preparing:"Готовлю звук…",openComposer:"Открыть страницу композитора",resume:"Продолжить"});
Object.assign(T.uk,{recReal:"запис",listenNoteRec:"Де є позначка «запис» — справжнє виконання з вільною ліцензією з Wikimedia Commons; решту зіграно в браузері за нотами.",trPrev:"Попередній фрагмент",trNext:"Наступний фрагмент",volume:"Гучність",seekLbl:"Перемотування",closePlayer:"Закрити плеєр",
  preparing:"Готую звук…",openComposer:"Відкрити сторінку композитора",resume:"Продовжити"});
Object.assign(T.ru,{recFail:"Эта запись сейчас не загрузилась — попробуй другую."});
Object.assign(T.uk,{recFail:"Цей запис зараз не завантажився — спробуй інший."});
Object.assign(T.en,{recFail:"This recording didn’t load right now — try another one."});
Object.assign(T.en,{recReal:"recording",listenNoteRec:"Items marked “recording” are real performances under free licences from Wikimedia Commons; the rest are played in your browser from the notes.",trPrev:"Previous excerpt",trNext:"Next excerpt",volume:"Volume",seekLbl:"Seek",closePlayer:"Close player",
  preparing:"Preparing audio…",openComposer:"Open the composer’s page",resume:"Resume"});

/* ---------- ноты ---------- */
const SEMI={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
function hz(n){const m=/^([A-G])([#b]?)(\d)$/.exec(n);if(!m)return 0;const midi=(+m[3]+1)*12+SEMI[m[1]]+(m[2]==="#"?1:m[2]==="b"?-1:0);return 440*Math.pow(2,(midi-69)/12)}
function parseSeq(str){
  const notes=[]; let at=0;
  for(const tok of str.trim().split(/\s+/)){
    if(tok==="|"||!tok) continue;
    const [n,d]=tok.split(":"); const dur=parseFloat(d)||1;
    if(n!=="_") for(const p of n.split("+")){const f=hz(p);if(f)notes.push({f,at,dur})}
    at+=dur;
  }
  return {notes,len:at};
}
const TAIL=1.4; // секунды на затухание после последней ноты
const trackDur=tr=>Math.max(...tr.v.map(v=>parseSeq(v.s).len))*60/tr.bpm+TAIL;
const fmtSec=x=>{x=Math.max(0,Math.floor(x));return Math.floor(x/60)+":"+String(x%60).padStart(2,"0")};
const ytLink=q=>"https://www.youtube.com/results?search_query="+encodeURIComponent(q);
// поисковый запрос настоящей записи: имя композитора и название по-английски
function trackQuery(key,tr){
  if(tr.q) return tr.q;
  const p=String(key).startsWith("c:")?S.pages.find(x=>x.id===key.slice(2)):null;
  const who=p?(catalogOf(p)?.en||p.custom?.i18n?.en?.name||info(p).name):composerName(key);
  return who+" "+(tr.t?.en||loc(tr.t));
}
/* настоящие записи для композиторов мировой базы: data/music/<q%32>.json (собирает tools/fetch_music.py),
   звук играет прямо с Wikimedia Commons (на claude.ai чужие файлы закрыты — там их нет). Ключ "r:<id страницы>" */
const RECS=new Map(), RECBUSY=new Set();
function recsOf(p){const q=p?.custom?.wd?.q; return !isClaude&&q?RECS.get(q)||null:null}
async function loadRecs(p){
  const q=p?.custom?.wd?.q; if(isClaude||!q||RECS.has(q)||RECBUSY.has(q)||!window.fetch) return;
  RECBUSY.add(q);
  try{const r=await fetch(`./data/music/${Number(q.slice(1))%32}.json`); RECS.set(q,(r.ok?await r.json():{})[q]||[])}catch{RECS.set(q,[])}
  finally{RECBUSY.delete(q)}
  if(RECS.get(q).length&&view==="page"&&S.pages.find(x=>x.id===current)?.custom?.wd?.q===q) render(true);
}
/* записи конкретных произведений (data/music_works, собирает tools/fetch_work_music.py): кнопка «Слухати»
   прямо в списке работ. Ключ "w:<id страницы>", номер — по порядку произведений, у которых запись есть */
const WREC=new Map(), WRECBUSY=new Set();
const wrecKey=p=>M[p.id]?"b:"+p.id:p.custom?.wd?.q||null;
async function loadWorkRecs(p){
  const k=p&&wrecKey(p); if(isClaude||!k||WREC.has(k)||WRECBUSY.has(k)||!window.fetch) return;
  WRECBUSY.add(k);
  const file=k.startsWith("b:")?"builtin":String(Number(k.slice(1))%32);
  try{const r=await fetch(`./data/music_works/${file}.json`); const j=r.ok?await r.json():{}; WREC.set(k,j[k.startsWith("b:")?k.slice(2):k]||{})}catch{WREC.set(k,{})}
  finally{WRECBUSY.delete(k)}
  if(Object.keys(WREC.get(k)).length&&view==="page"&&current===p.id) render(true);
}
// [{i: номер произведения, x: запись}] по порядку
function workRecList(p){const m=p&&WREC.get(wrecKey(p)); return m?Object.keys(m).map(Number).sort((a,b)=>a-b).map(i=>({i,x:m[i]})):[]}
function workRecPos(p,i){return workRecList(p).findIndex(r=>r.i===i)}
const recName=(x)=>{const t=x.t; if(typeof t==="string") return {ru:t,uk:t,en:t}; const en=t.en||t.uk||t.ru||""; return {ru:t.ru||en,uk:t.uk||en,en}};
function recPage(key){return S.pages.find(x=>x.id===String(key).slice(2))}
// фрагменты: готовые (TRACKS) или подобранные ИИ для композитора из коллекции (ключ "c:<id страницы>")
function tracksFor(key){
  if(String(key).startsWith("w:")){const p=recPage(key), list=workRecList(p); if(!list.length) return null;
    const i=info(p); return list.map(({i:k})=>{const [y,tt]=wk(i.works[k]||[]); return {t:tt||"",y:y||"",inst:"rec",q:(catalogOf(p)?.en||M[p.id]?.en?.name||info(p).name)+" "+(tt||"")}})}
  if(String(key).startsWith("r:")){const p=recPage(key), list=recsOf(p); if(!list?.length) return null;
    const who=catalogOf(p)?.en||p.custom?.i18n?.en?.name||info(p).name;
    return list.map(x=>({t:recName(x),y:x.y||"",inst:"rec",q:who+" "+recName(x).en}))}
  if(String(key).startsWith("c:")){const p=S.pages.find(x=>x.id===key.slice(2)); return p?.custom?.tracks?.length?p.custom.tracks:null}
  return TRACKS[key]||null;
}

/* ---------- синтезатор ---------- */
const INSTR={
  piano:{osc:[["triangle",1,1],["sine",2,.25],["sine",3,.06]],a:.004,decay:1.6,sus:0,rel:.25,lp:3800},
  organ:{osc:[["sine",1,1],["sine",2,.6],["sine",3,.3],["sine",4,.25],["sine",.5,.35]],a:.04,sus:.9,rel:.18,lp:4200},
  oboe:{osc:[["sawtooth",1,.6],["square",1,.25]],a:.07,sus:.85,rel:.2,lp:2200,vib:[5.2,.006]},
  violin:{osc:[["sawtooth",1,.7],["sawtooth",1.003,.4]],a:.05,sus:.85,rel:.15,lp:3200,vib:[5.6,.007]},
  strings:{osc:[["sawtooth",1,.5],["sawtooth",.997,.5],["sawtooth",1.004,.3]],a:.22,sus:.8,rel:.4,lp:1400},
  choir:{osc:[["sine",1,1],["triangle",2,.18],["sine",3,.1]],a:.12,sus:.85,rel:.35,lp:2600,vib:[4.8,.004]}
};
/* Синтез на чистой математике: волновые таблицы с ограничением гармоник (без «цифровой грязи»),
   огибающие, вибрато, небольшой зал (comb/allpass, как во Freeverb) и выравнивание громкости.
   Работает в фоновом потоке (Web Worker), поэтому страница не подвисает. */
function synthCore(job){
  const {sr,len,voices,instr,dyn,spb}=job, N=Math.ceil(len*sr), L=new Float32Array(N), R=new Float32Array(N);
  const TB=2048, tables={}, TWO_PI=Math.PI*2;
  function table(type,h){
    const key=type+h; if(tables[key]) return tables[key];
    const tb=new Float32Array(TB+1);
    for(let n=1;n<=h;n++){
      const a=type==="sine"?(n===1?1:0):type==="sawtooth"?1/n:type==="square"?(n%2?1/n:0):(n%2?(((n-1)/2)%2?-1:1)/(n*n):0);
      if(!a) continue;
      for(let i=0;i<=TB;i++) tb[i]+=a*Math.sin(TWO_PI*n*i/TB);
    }
    let m=0; for(let i=0;i<=TB;i++) m=Math.max(m,Math.abs(tb[i])); for(let i=0;i<=TB;i++) tb[i]/=m||1;
    return tables[key]=tb;
  }
  for(const v of voices){
    const I=instr[v.i], st=v.st||.98;
    for(const [f,at,d] of v.notes){
      const t0=.03+at*spb, dur=d*spb*st, peak=v.g*(f<200?1.1:f>1200?.7:1);
      const dec=I.decay?Math.max(.4,I.decay*(f<300?1.5:1))/4:0, relTc=I.rel/3;
      const life=I.decay?Math.min(I.a+dec*Math.log(peak/1e-4),dur+relTc*7):dur+I.rel;
      const s0=Math.floor(t0*sr), n=Math.min(N-s0,Math.ceil(life*sr)); if(n<=0) continue;
      const lpCut=Math.min(I.lp,f*8+800), envBuf=new Float32Array(n);
      // огибающая
      const susLvl=peak*(I.sus||0); let endLvl=0;
      for(let i=0;i<n;i++){
        const t=i/sr; let e;
        if(t<I.a) e=peak*t/I.a;
        else if(I.decay){e=peak*Math.exp(-(t-I.a)/dec); if(t>dur) e*=Math.exp(-(t-dur)/relTc)}
        else if(t<dur){e=susLvl+(peak-susLvl)*Math.exp(-(t-I.a)/.08); endLvl=e}
        else e=Math.max(0,endLvl*(1-(t-dur)/I.rel));
        envBuf[i]=e;
      }
      for(const [type,mul,g] of I.osc){
        const fr=f*mul, h=Math.max(1,Math.min(16,Math.floor(Math.min(lpCut,sr*.45)/fr))), tb=table(type,h);
        const amp=g/I.osc.length*1.6, inc=fr*TB/sr, vib=I.vib;
        let ph=(f*13.7)%TB; // разная начальная фаза у слоёв — звук «живее»
        for(let i=0;i<n;i++){
          const e=envBuf[i]; if(e<1e-5&&i>I.a*sr){if(I.decay) break; continue}
          const ix=ph|0, fr2=ph-ix, x=tb[ix]+(tb[ix+1]-tb[ix])*fr2;
          const smp=x*e*amp, j=s0+i; L[j]+=smp; R[j]+=smp;
          ph+=vib&&i>sr*.15?inc*(1+vib[1]*Math.sin(TWO_PI*vib[0]*i/sr)):inc;
          if(ph>=TB) ph-=TB;
        }
      }
    }
  }
  // динамика (громко/тихо по долям)
  if(dyn&&dyn.length){
    const pts=dyn.map(([b,g])=>[Math.floor((.03+b*spb)*sr),g]);
    for(let p=0;p<pts.length;p++){const [a,g]=pts[p], z=p+1<pts.length?pts[p+1][0]:N; for(let i=a;i<z&&i<N;i++){L[i]*=g;R[i]*=g}}
  }
  // зал: 4 гребенчатых и 2 всепропускающих фильтра на канал
  function reverb(src,spread){
    const k=sr/44100, combs=[1116,1188,1277,1356].map(d=>({buf:new Float32Array(Math.round((d+spread)*k)),i:0,st:0}));
    const aps=[556,441].map(d=>({buf:new Float32Array(Math.round((d+spread)*k)),i:0}));
    const out=new Float32Array(src.length), fb=.8, damp=.3;
    for(let n=0;n<src.length;n++){
      const x=src[n]*.12; let y=0;
      for(const c of combs){const o=c.buf[c.i]; c.st=o*(1-damp)+c.st*damp; c.buf[c.i]=x+c.st*fb; if(++c.i>=c.buf.length)c.i=0; y+=o}
      for(const a of aps){const o=a.buf[a.i]; const z=-y+o; a.buf[a.i]=y+o*.5; if(++a.i>=a.buf.length)a.i=0; y=z}
      out[n]=y;
    }
    return out;
  }
  const wl=reverb(L,0), wr=reverb(R,23);
  let peak=0;
  for(let i=0;i<N;i++){L[i]=L[i]*.8+wl[i]*.9; R[i]=R[i]*.8+wr[i]*.9; peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]))}
  // одинаковая громкость у всех фрагментов
  const gain=peak>0?.82/peak:1;
  for(let i=0;i<N;i++){L[i]*=gain; R[i]*=gain}
  return {L,R,sr};
}
let WORKER=null, JOB=0;
const JOBS=new Map();
function worker(){
  if(WORKER!==null) return WORKER;
  try{
    const src=`const synthCore=${synthCore.toString()};onmessage=e=>{const r=synthCore(e.data.job);postMessage({id:e.data.id,r},[r.L.buffer,r.R.buffer])}`;
    WORKER=new Worker(URL.createObjectURL(new Blob([src],{type:"text/javascript"})));
    WORKER.onmessage=e=>{const cb=JOBS.get(e.data.id); JOBS.delete(e.data.id); cb?.(e.data.r)};
    WORKER.onerror=()=>{WORKER=false; for(const [id,cb] of JOBS){JOBS.delete(id); cb(null)}};
  }catch{WORKER=false}
  return WORKER;
}
function synth(job){
  return new Promise(res=>{
    const w=worker();
    if(!w){setTimeout(()=>res(synthCore(job)),0);return}
    const id=++JOB; JOBS.set(id,r=>res(r||synthCore(job))); w.postMessage({id,job});
  });
}

/* ---------- просчёт фрагмента (с кэшем) ---------- */
const PCM=new Map(), PENDING=new Map(), BUFS=new Map();
function renderTrack(key,k){
  const id=key+":"+k;
  if(PCM.has(id)) return Promise.resolve(PCM.get(id));
  if(PENDING.has(id)) return PENDING.get(id);
  const tr=tracksFor(key)[k];
  const job={sr:32000,len:trackDur(tr),spb:60/tr.bpm,dyn:tr.dyn||null,instr:INSTR,
    voices:tr.v.map(v=>({i:v.i,g:v.g,st:v.st,notes:parseSeq(v.s).notes.map(n=>[n.f,n.at,n.dur])}))};
  const p=synth(job).then(r=>{PCM.set(id,r);PENDING.delete(id);return r});
  PENDING.set(id,p); return p;
}
function bufferFor(id){
  if(BUFS.has(id)) return BUFS.get(id);
  const r=PCM.get(id); if(!r||!AC) return null;
  const b=AC.createBuffer(2,r.L.length,r.sr); b.copyToChannel(r.L,0); b.copyToChannel(r.R,1);
  BUFS.set(id,b); return b;
}
/* ---------- настоящие записи (audio/*.mp3), играют потоково через <audio> ---------- */
const RECFAIL=new Set();
const recFor=(key,k)=>{const id=key+":"+k; if(RECFAIL.has(id)) return null;
  if(String(key).startsWith("w:")){const p=recPage(key), x=workRecList(p)[k]?.x; if(!x) return null;
    const sur=(info(p).name||"").split(/\s+/).pop().toLowerCase(), by=x.by&&!x.by.toLowerCase().includes(sur)&&!/^user:/i.test(x.by)?x.by:"";
    return {src:x.src,dur:x.d,performer:by,license:x.lic,file:x.f.replace(/^File:/,"")}}
  if(String(key).startsWith("r:")){const p=recPage(key), x=recsOf(p)?.[k]; if(!x) return null;
    const sur=(info(p).name||"").split(/\s+/).pop().toLowerCase(), by=x.by&&!x.by.toLowerCase().includes(sur)&&!/^user:/i.test(x.by)?x.by:"";
    return {src:x.src,dur:x.d,performer:by,license:x.lic,file:x.f.replace(/^File:/,""),t:recName(x)}}
  return RECORDINGS[id]||null};
const durOf=(key,k)=>recFor(key,k)?.dur||trackDur(tracksFor(key)[k]);
// у записи может быть своё название (например, вся первая часть симфонии, а не только тема)
const trTitle=(key,k)=>{const r=recFor(key,k); return r?.t?loc(r.t):loc(tracksFor(key)[k].t)};
let MEDIA=null;
function media(){
  if(MEDIA) return MEDIA;
  MEDIA=new Audio(); MEDIA.preload="auto";
  MEDIA.addEventListener("ended",()=>{if(P?.real&&P.playing)trackEnded()});
  MEDIA.addEventListener("error",()=>{ // файл не загрузился — тот же фрагмент сыграет синтезатор
    if(!P?.real) return; const {key,k}=P, at=MEDIA.currentTime||P.offset||0;
    RECFAIL.add(key+":"+k); P=null; if(view==="page") render(true);
    if(/^[rw]:/.test(String(key))){toast(t("recFail")); paintAll(); mediaSession(); return}
    playTrack(key,k,at);
  });
  return MEDIA;
}
const idle=fn=>window.requestIdleCallback?requestIdleCallback(fn,{timeout:2000}):setTimeout(fn,400);
function warmUp(key){ if(tracksFor(key)&&!recFor(key,0)) idle(()=>renderTrack(key,0).catch(()=>{})) }
// просчитать все фрагменты композитора по очереди в фоне — к нажатию ▶ всё уже готово
function warmAll(key){
  const list=tracksFor(key); if(!list) return;
  let k=0; const next=()=>{ if(k>=list.length) return; const i=k++; if(recFor(key,i)) return idle(next); renderTrack(key,i).catch(()=>{}).then(()=>idle(next)) };
  idle(next);
}

/* ---------- воспроизведение ---------- */
let AC=null, OUT=null, P=null, RAF=0, DRAG=null;
// P = {key,k,dur,offset,startedAt,playing,loading,src}
let VOL=(()=>{try{const v=parseFloat(localStorage.getItem("folio-vol"));if(v>=0&&v<=1)return v}catch{}return .85})();
function audioCtx(){
  if(AC) return AC;
  const C=window.AudioContext||window.webkitAudioContext; if(!C) return null;
  AC=new C(); OUT=AC.createGain(); OUT.gain.value=VOL; OUT.connect(AC.destination);
  return AC;
}
const pos=()=>!P?0:P.real?(MEDIA?.currentTime||0):P.playing?Math.min(P.dur,AC.currentTime-P.startedAt):P.offset;
function killSrc(){
  if(P?.src){P.src.onended=null;try{P.src.stop()}catch{}P.src.disconnect();P.src=null}
  if(P?.real&&MEDIA) MEDIA.pause();
}
function startAt(sec){
  if(P.real){
    const m=media(); m.volume=VOL;
    try{m.currentTime=Math.max(0,Math.min(sec,(m.duration||P.dur)-.1))}catch{}
    P.playing=true; paintAll(); tick();
    m.play().then(()=>{if(P?.real){P.loading=false;paintAll()}}).catch(()=>{if(P?.real){P.playing=false;paintAll()}});
    return;
  }
  const buf=bufferFor(P.key+":"+P.k); if(!buf) return;
  killSrc();
  sec=Math.max(0,Math.min(sec,buf.duration-.05));
  const src=AC.createBufferSource(); src.buffer=buf; src.connect(OUT);
  src.onended=()=>{if(P&&P.src===src&&P.playing)trackEnded()};
  src.start(0,sec);
  Object.assign(P,{src,playing:true,offset:sec,startedAt:AC.currentTime-sec});
  paintAll(); tick();
}
async function playTrack(key,k,from=0){
  if(!audioCtx()){toast(t("noAudio"));return}
  if(AC.state==="suspended") AC.resume();
  if(P&&P.key===key&&P.k===k&&!P.loading){ if(from){seek(from);if(!P.playing)resume()} else P.playing?pause():resume(); return }
  killSrc();
  const rec=recFor(key,k);
  if(rec){
    const m=media();
    P={key,k,dur:rec.dur,offset:from,playing:false,loading:true,real:true};
    if(m.getAttribute("src")!==rec.src){m.src=rec.src; m.load()}
    paintAll(); mediaSession();
    const go=()=>{if(!P||P.key!==key||P.k!==k||!P.real) return; if(m.duration) P.dur=m.duration; P.loading=false; startAt(from)};
    if(m.readyState>=1) go(); else m.addEventListener("loadedmetadata",go,{once:true});
    return;
  }
  P={key,k,dur:trackDur(tracksFor(key)[k]),offset:from,playing:false,loading:!PCM.has(key+":"+k)};
  paintAll(); mediaSession();
  try{ await renderTrack(key,k) }catch{ P=null; paintAll(); toast(t("noAudio")); return }
  if(!P||P.key!==key||P.k!==k) return; // пока готовился звук, выбрали другой фрагмент
  P.loading=false; startAt(from);
  if(k+1<tracksFor(key).length&&!recFor(key,k+1)) idle(()=>renderTrack(key,k+1).catch(()=>{}));
}
function pause(){ if(!P||!P.playing) return; P.offset=pos(); killSrc(); P.playing=false; paintAll(); mediaSession() }
function resume(){ if(!P||P.playing||P.loading) return; startAt(P.offset>=P.dur-.1?0:P.offset); mediaSession() }
function seek(sec){
  if(!P||P.loading) return;
  sec=Math.max(0,Math.min(P.dur,sec));
  if(P.real&&!P.playing){try{media().currentTime=sec}catch{} P.offset=sec; paintAll(); return}
  if(P.playing) startAt(sec); else {P.offset=sec; paintAll()}
}
function stepTrack(d){
  if(!P) return;
  const k=P.k+d;
  if(k<0){seek(0);return}
  if(k>=tracksFor(P.key).length) return;
  playTrack(P.key,k);
}
function trackEnded(){
  if(P.k+1<tracksFor(P.key).length) playTrack(P.key,P.k+1);
  else {killSrc(); P.playing=false; P.offset=P.dur; paintAll(); mediaSession()}
}
function stopTrack(){ killSrc(); if(MEDIA){MEDIA.pause()} P=null; paintAll(); mediaSession() }
function setVolume(v){
  VOL=Math.max(0,Math.min(1,v));
  if(OUT) OUT.gain.setTargetAtTime(VOL,AC.currentTime,.03);
  if(MEDIA) MEDIA.volume=VOL;
  try{localStorage.setItem("folio-vol",String(VOL))}catch{}
}
function tick(){
  cancelAnimationFrame(RAF);
  const f=()=>{ if(!P||!P.playing) return; paintProgress(); RAF=requestAnimationFrame(f) };
  f();
}

/* ---------- кнопки на экране блокировки и в системе (если браузер поддерживает) ---------- */
function mediaSession(){
  const ms=navigator.mediaSession; if(!ms) return;
  try{
    if(!P){ms.metadata=null;ms.playbackState="none";return}
    const tr=tracksFor(P.key)[P.k];
    ms.metadata=new MediaMetadata({title:trTitle(P.key,P.k),artist:composerName(P.key),album:"Folio"});
    ms.playbackState=P.playing?"playing":"paused";
    ms.setActionHandler("play",resume); ms.setActionHandler("pause",pause);
    ms.setActionHandler("previoustrack",()=>stepTrack(-1)); ms.setActionHandler("nexttrack",()=>stepTrack(1));
    ms.setActionHandler("seekto",d=>seek(d.seekTime));
  }catch{}
}

/* ---------- внешний вид ---------- */
const ICO={
  play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
  pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/></svg>',
  prev:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM20 5.5v13L9.5 12z" fill="currentColor"/></svg>',
  next:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM4 5.5v13L14.5 12z" fill="currentColor"/></svg>',
  vol:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  close:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};
function composerName(key){
  if(String(key).startsWith("c:")){const p=S.pages.find(x=>x.id===key.slice(2)); return p?info(p).name:""}
  if(M[key]) return M[key][LANG].name;
  const c=CATALOG.find(c=>TRACK_BY_EN[c.en]===key); return c?c[LANG]:"";
}
const isCur=(key,k)=>P&&P.key===key&&P.k===k;
const cur0=isCur;
function btnState(key,k){ return !isCur(key,k)?"play":P.loading?"loading":P.playing?"pause":"play" }
function tracksHTML(key){
  const list=tracksFor(key); if(!list) return "";
  return `<div class="listen"><h4 class="flabel">${t("listen")}</h4>
    ${list.map((tr,k)=>{const rec=recFor(key,k), d=cur0(key,k)?P.dur:durOf(key,k), cur=isCur(key,k), at=cur?pos():0;
      return `<div class="track ${cur?"on":""}" data-tk="${key}:${k}">
        <button class="play ${btnState(key,k)}" type="button" data-action="play" data-key="${key}" data-k="${k}" aria-label="${cur&&P.playing?t("pause"):t("play")}">${cur&&P.playing?ICO.pause:ICO.play}</button>
        <div class="tinfo"><b>${esc(trTitle(key,k))}</b><span>${loc(tr.y)?esc(loc(tr.y))+" · ":""}${rec?`<span class="rec-badge">${t("recReal")}</span> ${esc(loc(rec.performer)||"")}${rec.license?` · <a href="${esc(fileLink(rec.file))}" target="_blank" rel="noopener">${esc(rec.license)}</a>`:""}`:t("inst_"+tr.inst)}</span>
          <input class="seek" type="range" min="0" max="${d.toFixed(2)}" step="0.1" value="${at.toFixed(2)}" data-key="${key}" data-k="${k}" aria-label="${esc(t("seekLbl"))}: ${esc(trTitle(key,k))}" style="--p:${(at/d*100).toFixed(2)}%"></div>
        <span class="ttime"><span class="cur">${fmtSec(at)}</span> / ${fmtSec(d)}</span>
        <a class="yt" href="${ytLink(trackQuery(key,tr))}" target="_blank" rel="noopener">${t("full")}</a></div>`}).join("")}
    <p class="gal-note">${list.some((_,k)=>recFor(key,k))?t("listenNoteRec"):t("listenNote")}${String(key).startsWith("c:")?" "+t("aiNotes"):""}</p></div>`;
}
function workRecHTML(p,i){
  const pos=workRecPos(p,i); if(pos<0) return "";
  const key="w:"+p.id, rec=recFor(key,pos); if(!rec) return "";
  const cur=isCur(key,pos), d=cur?P.dur:rec.dur, at=cur?pos_():0, st=btnState(key,pos);
  return `<div class="wrec${cur?" on":""}" data-tk="${key}:${pos}">
    <button class="play ${st}" type="button" data-action="play" data-key="${key}" data-k="${pos}" aria-label="${st==="pause"?t("pause"):t("play")}">${st==="pause"?ICO.pause:ICO.play}</button>
    <input class="seek" type="range" min="0" max="${(+d).toFixed(2)}" step="0.1" value="${at.toFixed(2)}" data-key="${key}" data-k="${pos}" aria-label="${esc(t("seekLbl"))}" style="--p:${(at/d*100).toFixed(2)}%">
    <span class="ttime"><span class="cur">${fmtSec(at)}</span> / ${fmtSec(d)}</span>
    <span class="wrec-src"><span class="rec-badge">${t("recReal")}</span>${rec.performer?" "+esc(rec.performer):""} · <a href="${esc(fileLink(rec.file))}" target="_blank" rel="noopener">${esc(rec.license)}</a></span></div>`;
}
const pos_=()=>pos();
function setRange(el,sec,dur){ if(el===DRAG) return; el.value=sec.toFixed(2); el.style.setProperty("--p",(sec/dur*100).toFixed(2)+"%") }
function paintProgress(){
  if(!P) return;
  const at=pos(), id=P.key+":"+P.k;
  document.querySelectorAll(`.track[data-tk="${id}"],.wrec[data-tk="${id}"]`).forEach(row=>{
    const r=row.querySelector(".seek"); if(r) setRange(r,at,P.dur);
    const c=row.querySelector(".cur"); if(c&&DRAG!==r) c.textContent=fmtSec(at);
  });
  const ms=document.querySelector("#mp .seek"); if(ms){ if(+ms.max!==+P.dur.toFixed(2)){ms.max=P.dur.toFixed(2); const tt=document.querySelector("#mp .mp-tot"); if(tt) tt.textContent=fmtSec(P.dur)} setRange(ms,at,P.dur) }
  const mc=document.querySelector("#mp .mp-cur"); if(mc&&DRAG!==ms) mc.textContent=fmtSec(at);
}
function paintAll(){
  // строки фрагментов на странице композитора
  document.querySelectorAll(".track[data-tk],.wrec[data-tk]").forEach(row=>{
    const tk=row.dataset.tk, cut=tk.lastIndexOf(":"), key=tk.slice(0,cut), k=tk.slice(cut+1), cur=isCur(key,+k), st=btnState(key,+k), b=row.querySelector(".play");
    row.classList.toggle("on",!!cur);
    if(b){b.className="play "+st; b.innerHTML=st==="pause"?ICO.pause:ICO.play; b.setAttribute("aria-label",st==="pause"?t("pause"):st==="loading"?t("preparing"):t("play"))}
    if(!cur){const r=row.querySelector(".seek"); if(r&&r!==DRAG){r.value=0;r.style.setProperty("--p","0%")} const c=row.querySelector(".cur"); if(c) c.textContent="0:00"}
  });
  renderMini(); paintProgress();
  document.body.classList.toggle("has-mp",!!P);
}
function renderMini(){
  const el=document.getElementById("mp"); if(!el) return;
  if(!P){el.hidden=true;el.innerHTML="";el.dataset.tk="";return}
  const list=tracksFor(P.key); if(!list){stopTrack();return}
  const tr=list[P.k], n=list.length, id=P.key+":"+P.k, st=P.loading?"loading":P.playing?"pause":"play";
  const page=S.pages.find(p=>trackKey(p)===P.key);
  if(el.dataset.tk!==id||el.dataset.lang!==LANG){
    el.dataset.tk=id; el.dataset.lang=LANG; el.hidden=false;
    el.innerHTML=`<div class="mp-in">
      <div class="mp-ctl">
        <button class="mp-btn" type="button" data-action="mp-prev" aria-label="${t("trPrev")}" title="${t("trPrev")}">${ICO.prev}</button>
        <button class="mp-play" type="button" data-action="mp-toggle"></button>
        <button class="mp-btn" type="button" data-action="mp-next" aria-label="${t("trNext")}" title="${t("trNext")}" ${P.k+1>=n?"disabled":""}>${ICO.next}</button>
      </div>
      <div class="mp-info">
        <div class="mp-line">${page?`<button class="mp-title" type="button" data-action="mp-open" data-id="${esc(page.id)}" title="${t("openComposer")}">${esc(trTitle(P.key,P.k))}</button>`:`<span class="mp-title">${esc(trTitle(P.key,P.k))}</span>`}
          <span class="mp-sub">${esc(composerName(P.key))} · ${P.k+1}/${n}</span></div>
        <div class="mp-seekrow"><span class="mp-cur">0:00</span><input class="seek" type="range" min="0" max="${P.dur.toFixed(2)}" step="0.1" value="0" data-mini="1" aria-label="${esc(t("seekLbl"))}"><span class="mp-tot">${fmtSec(P.dur)}</span></div>
      </div>
      <label class="mp-vol" title="${t("volume")}">${ICO.vol}<input class="vol" type="range" min="0" max="1" step="0.01" value="${VOL}" aria-label="${t("volume")}" style="--p:${VOL*100}%"></label>
      <button class="mp-btn" type="button" data-action="mp-close" aria-label="${t("closePlayer")}" title="${t("closePlayer")}">${ICO.close}</button>
    </div>`;
  }
  const b=el.querySelector(".mp-play");
  b.className="mp-play "+st; b.innerHTML=st==="pause"?ICO.pause:ICO.play;
  b.setAttribute("aria-label",st==="pause"?t("pause"):st==="loading"?t("preparing"):t("play"));
}

/* ---------- управление ---------- */
document.addEventListener("input",e=>{
  const r=e.target;
  if(r.classList?.contains("vol")){setVolume(+r.value);r.style.setProperty("--p",(r.value*100)+"%");return}
  if(!r.classList?.contains("seek")) return;
  DRAG=r;
  const max=+r.max||1; r.style.setProperty("--p",(r.value/max*100)+"%");
  const lbl=r.dataset.mini?document.querySelector("#mp .mp-cur"):r.closest(".track")?.querySelector(".cur");
  if(lbl) lbl.textContent=fmtSec(+r.value);
});
document.addEventListener("change",e=>{
  const r=e.target; if(!r.classList?.contains("seek")) return;
  DRAG=null;
  if(r.dataset.mini){seek(+r.value);return}
  const key=r.dataset.key, k=+r.dataset.k;
  if(isCur(key,k)) seek(+r.value); else playTrack(key,k,+r.value);
});
document.addEventListener("keydown",e=>{
  // пробел — пауза/продолжить, когда фокус не в поле ввода и не на кнопке
  if(e.code!=="Space"||!P||LB||e.target.closest?.("input,textarea,select,button,a,[contenteditable],dialog,[role=button]")) return;
  e.preventDefault(); P.playing?pause():resume();
});
