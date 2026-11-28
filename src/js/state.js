/* =====================================================================
   СОСТОЯНИЕ И СОХРАНЕНИЕ
   ===================================================================== */
const KEY="foliant-v2";
let LANG=(()=>{try{const l=localStorage.getItem("folio-lang");if(LANGS[l])return l}catch{}const n=(navigator.language||"").slice(0,2);return n==="uk"?"uk":n==="en"?"en":"ru"})();
const t=(k,...a)=>{const v=T[LANG][k]??T.ru[k];return typeof v==="function"?v(...a):v};
const loc=o=>o==null?"":typeof o==="string"?o:(o[LANG]??o.ru??"");

function migrate(s){
  if(!s||!Array.isArray(s.pages)) s={pages:[],history:[]};
  s.history=s.history||[]; s.terms=s.terms||{}; s.seenTerms=s.seenTerms||{}; if(!Array.isArray(s.notes)) s.notes=[];
  for(const p of s.pages){
    if(p.extraFacts){p.extra={ru:p.extraFacts};delete p.extraFacts}
    // заметки: раньше — один общий текст, теперь — отдельные листки на доске (p.board)
    if(!Array.isArray(p.board)) p.board=[];
    if(typeof p.notes==="string"&&p.notes.trim()){p.board.push(...splitOldNotes(p.notes,p.addedAt));}
    if("notes" in p) delete p.notes;
    const c=p.custom;
    if(c&&!c.i18n){
      const i18n={};
      if(Array.isArray(c.bio)) i18n.ru={name:c.name,country:c.country||"",movement:c.movement||"",coverT:c.cover?.t||"",bio:c.bio,works:c.works||[],facts:c.facts||[]};
      p.custom={disc:c.disc||"art",seedName:c.name,years:c.years||"",palette:c.palette||null,coverY:c.cover?.y||"",term:c.movement?resolveTerm("",c.movement):"",i18n};
    }
  }
  return s;
}
function splitOldNotes(txt,at){
  const marks=["ru","uk","en"].map(l=>T[l]?.notesFrom).filter(Boolean);
  const out=[]; let k=0;
  for(const raw of txt.split(/\n{2,}(?=— )/)){
    const b=raw.trim(); if(!b) continue;
    const m=marks.find(x=>b.startsWith("— "+x));
    const id=(at||Date.now()).toString(36)+"-"+(k++);
    if(m){const nl=b.indexOf("\n"), head=nl>0?b.slice(2+m.length,nl):"", body=nl>0?b.slice(nl+1):"";
      out.push({id,t:body.trim(),q:head.replace(/^:\s*/,"").trim(),ai:1,at:at||Date.now()});}
    else out.push({id,t:b,at:at||Date.now()});
  }
  return out;
}
let S={pages:[],history:[]};
try{S=JSON.parse(localStorage.getItem(KEY))||S}catch{}
S=migrate(S);
let view="home", current=null, filter="all", gfilter=null, aiQueue=0, modalDisc="art", confirmRemove=false;
let sample=null, dbDoc=null, dbTimer=null, bannerKey="", isClaude=!!window.claude?.use;
let aiSug=null;               // {name,disc,why,lang} | "loading" | null
let termOpen=null;            // {key,label,disc}
const generating=new Set();   // "id:lang"
const moreBusy=new Set();
const termBusy=new Set();     // "key:lang"
const termErr={};

function save(){
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}
  if(!dbDoc) return;
  clearTimeout(dbTimer);
  dbTimer=setTimeout(()=>{dbDoc.set(JSON.parse(JSON.stringify(S))).catch(()=>{bannerKey="bSaveFail";render(true)})},700);
}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=ts=>new Date(ts).toLocaleDateString(LOCALE[LANG],{day:"numeric",month:"short"});
const wk=w=>Array.isArray(w)?w:[w.y,w.t,w.n];
function log(ev,extra={}){S.history.push({t:Date.now(),ev,type:(ev==="study"||ev==="full")?"study":"add",...extra})}
function toast(m){const el=document.getElementById("toast");el.textContent=m;el.classList.add("show");clearTimeout(el._h);el._h=setTimeout(()=>el.classList.remove("show"),2600)}

/* единое представление мастера на текущем языке */
function info(p){
  const m=M[p.id];
  if(m){const L=m[LANG];return {name:L.name,disc:m.disc,country:L.country,years:m.years,term:m.term,movement:termName(m.term),bio:L.bio,works:L.works,facts:L.facts,ready:true}}
  const c=p.custom, L=c.i18n?.[LANG], any=L||Object.values(c.i18n||{})[0];
  return {name:L?.name||any?.name||c.seedName,disc:c.disc,country:L?.country||"",years:c.years||"",term:c.term||"",
    movement:termName(c.term,L?.movement||any?.movement||""),bio:L?.bio,works:L?.works,facts:L?.facts,ready:!!L?.bio,coverT:L?.coverT||any?.coverT||"",wiki:L?.wiki||null,src:L?.src||""};
}
const hasContent=p=>!!M[p.id]||Object.values(p.custom?.i18n||{}).some(x=>x?.bio);
const pct=p=>hasContent(p)?Math.round(Object.values(p.read).filter(Boolean).length/3*100):0;
function termName(key,fallback){return TERMS[key]?.[LANG]?.name||S.terms?.[key]?.[LANG]?.name||GENRES[key]?.[LANG]||fallback||""}
function nameOf(id,fallback){const p=S.pages.find(x=>x.id===id);if(p)return info(p).name;if(M[id])return M[id][LANG].name;return fallback||""}
function termButton(i,tag="button"){
  if(!i.term||!i.movement) return "";
  const icon=ICONS[i.term]||ICONS[i.disc]||ICONS.art;
  const attrs=`data-action="term" data-term="${esc(i.term)}" data-label="${esc(i.movement)}" data-disc="${esc(i.disc)}" title="${esc(t("termHint"))}"`;
  return tag==="span"?`<span class="term" role="button" ${attrs}>${icon}${esc(i.movement)}</span>`:`<button type="button" class="term" ${attrs}>${icon}${esc(i.movement)}</button>`;
}

