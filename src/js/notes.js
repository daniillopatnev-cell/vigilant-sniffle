/* =====================================================================
   НОТАТКИ: пробковая доска со стикерами.
   - у каждого мастера своя доска (p.board), на странице «Нотатки» — все сразу + общие (S.notes);
   - листок: заголовок (n.h; у ответа ИИ — вопрос n.q), текст n.t, цвет n.c, дата n.at, ai — из разговора с ИИ.
   ===================================================================== */
Object.assign(T.ru,{navNotes:"Заметки",notePin:"Приколоть",noteEmpty:"Здесь появятся твои заметки — каждая на отдельном листке.",noteEmptyAll:"Пока пусто. Приколи первую мысль — здесь или на странице любого мастера.",
  noteDel:"Удалить",noteDelAsk:"Удалить?",noteColor:"Другой цвет бумаги",noteAI:"из разговора с ИИ",noteOpen:"Открыть мастера",noteKeys:"Ctrl + Enter — приколоть",
  noteGone:"Заметка удалена",noteUndo:"Вернуть",notesPinned:"Приколотые заметки",notesBack:"К моей коллекции",notesAll:"Все",noteMine:"моя заметка",
  noteCount:n=>`${n} ${n%10===1&&n%100!==11?"листок":n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?"листка":"листков"}`});
Object.assign(T.uk,{navNotes:"Нотатки",notePin:"Приколоти",noteEmpty:"Тут з’являтимуться твої нотатки — кожна на окремому аркуші.",noteEmptyAll:"Поки порожньо. Приколи першу думку — тут або на сторінці будь-якого майстра.",
  noteDel:"Видалити",noteDelAsk:"Видалити?",noteColor:"Інший колір паперу",noteAI:"з розмови з ШІ",noteOpen:"Відкрити майстра",noteKeys:"Ctrl + Enter — приколоти",
  noteGone:"Нотатку видалено",noteUndo:"Повернути",notesPinned:"Прикріплені нотатки",notesBack:"До моєї колекції",notesAll:"Усі",noteMine:"моя нотатка",
  noteCount:n=>`${n} ${n%10===1&&n%100!==11?"аркуш":n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?"аркуші":"аркушів"}`});
Object.assign(T.en,{navNotes:"Notes",notePin:"Pin it",noteEmpty:"Your notes will appear here — each on its own sheet.",noteEmptyAll:"Nothing here yet. Pin your first thought — here or on any master’s page.",
  noteDel:"Delete",noteDelAsk:"Delete?",noteColor:"Another paper colour",noteAI:"from the AI conversation",noteOpen:"Open the master",noteKeys:"Ctrl + Enter to pin",
  noteGone:"Note deleted",noteUndo:"Undo",notesPinned:"Pinned notes",notesBack:"Back to my collection",notesAll:"All",noteMine:"my note",
  noteCount:n=>`${n} ${n===1?"sheet":"sheets"}`});

const PAPERS=["sun","cream","sage","rose","sky"];
const TILTS=[-1.3,.8,-.6,1.1,-.9,.4,1.4,-.3];
let noteFresh=null, noteDelArm=null, noteUndo=null, notesFilter="all";
const nHash=s=>{let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))|0;return Math.abs(h)};
const notePaper=n=>PAPERS[(n.c??0)%PAPERS.length];
const noteId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

// все листки: общие + со страниц мастеров, новые сверху
function allNotes(){
  const out=(S.notes||[]).map(n=>({n,p:null}));
  for(const p of S.pages) for(const n of p.board||[]) out.push({n,p});
  return out.sort((a,b)=>b.n.at-a.n.at);
}
function findNote(id){
  const g=(S.notes||[]).find(x=>x.id===id); if(g) return {n:g,list:S.notes,p:null};
  for(const p of S.pages){const n=(p.board||[]).find(x=>x.id===id); if(n) return {n,list:p.board,p}}
  return null;
}
// заголовок и текст листка: у ответа ИИ заголовок — вопрос; у своей заметки — первая строка (если она короткая)
function noteParts(n){
  if(n.ai) return {h:n.q||"",b:n.t||""};
  if(n.h!=null) return {h:n.h,b:n.t||""};
  const s=(n.t||"").trim(), nl=s.indexOf("\n");
  if(nl>0&&nl<=90) return {h:s.slice(0,nl).trim(),b:s.slice(nl+1).trim()};
  return s.length<=70?{h:s,b:""}:{h:"",b:s};
}
function splitNew(s){const n={t:s};const {h,b}=noteParts(n);return {h,t:b}}

function noteCard(n,p,all){
  const k=nHash(n.id), {h,b}=noteParts(n), who=p?info(p).name:"";
  return `<article class="nc nc-${notePaper(n)}${noteFresh===n.id?" nc-new":""}" style="--tilt:${TILTS[k%TILTS.length]}deg" data-n="${esc(n.id)}">
    <span class="nc-tape" aria-hidden="true"></span>
    <div class="nc-tools">
      ${all&&p?`<button type="button" data-action="note-go" data-id="${esc(p.id)}" title="${esc(t("noteOpen"))}" aria-label="${esc(t("noteOpen")+": "+who)}">↗</button>`:""}
      <button type="button" class="nc-dot" data-action="note-color" data-n="${esc(n.id)}" title="${esc(t("noteColor"))}" aria-label="${esc(t("noteColor"))}"></button>
      <button type="button" class="nc-del${noteDelArm===n.id?" armed":""}" data-action="note-del" data-n="${esc(n.id)}" title="${esc(t("noteDel"))}" aria-label="${esc(t("noteDel"))}">${noteDelArm===n.id?t("noteDelAsk"):"×"}</button>
    </div>
    ${h?`<textarea class="nc-h" data-action="note-edit" data-f="h" data-n="${esc(n.id)}" rows="1" aria-label="${esc(t("notes"))}">${esc(h)}</textarea>`:""}
    ${h&&b?`<hr class="nc-rule">`:""}
    ${b?`<textarea class="nc-t" data-action="note-edit" data-f="t" data-n="${esc(n.id)}" rows="1" aria-label="${esc(t("notes"))}">${esc(b)}</textarea>`:""}
    <footer class="nc-foot">${n.ai?`<b>✦</b> ${t("noteAI")} · `:""}${all?(who?`<span class="nc-who">${esc(who)}</span> · `:""):""}${fmt(n.at)}</footer>
  </article>`;
}
function composer(pid){
  return `<form class="nb-new" id="nb-new" data-p="${esc(pid||"")}">
    <span class="nc-pin" aria-hidden="true"></span>
    <textarea id="nb-in" data-action="note-new" rows="3" placeholder="${esc(t("notesPh"))}" aria-label="${esc(t("notesPh"))}"></textarea>
    <div class="nb-bar"><span class="hint">${t("noteKeys")}</span><button class="btn" type="submit">${t("notePin")}</button></div>
  </form>`;
}
// доска на странице мастера
function boardGrid(p){
  const b=p.board||[];
  return b.length?b.map(n=>noteCard(n,p,false)).join(""):`<p class="nb-empty">${t("noteEmpty")}</p>`;
}
function notesSection(p,num){
  return `<section class="sec" aria-labelledby="s-notes"><div class="sec-label"><span class="num">${num}</span><h3 id="s-notes">${t("notes")}</h3></div>
    <div class="board">${composer(p.id)}<div class="nb-grid" id="nb-grid">${boardGrid(p)}</div></div></section>`;
}
// страница «Нотатки»: все листки, фильтр по искусству
function notesItems(){return allNotes().filter(({p})=>notesFilter==="all"||(p&&info(p).disc===notesFilter))}
function notesGrid(){
  const items=notesItems();
  return items.length?items.map(({n,p})=>noteCard(n,p,true)).join(""):`<p class="nb-empty">${t(allNotes().length?"noteEmpty":"noteEmptyAll")}</p>`;
}
function notesHead(){
  const n=notesItems().length;
  return `<h2 class="nb-title">${t("notesPinned")} <small>· ${String(n).padStart(2,"0")}</small></h2>
    <div class="nb-chips" role="group">${[["all",t("notesAll")],["art",t("disc_art")],["lit",t("disc_lit")],["music",t("disc_music")]].map(([k,l])=>
      `<button type="button" data-action="notes-filter" data-f="${k}" aria-pressed="${notesFilter===k}">${esc(l)}</button>`).join("")}</div>`;
}
function notesView(){
  return `<div class="nb-back"><button class="linkbtn" type="button" data-action="nav" data-view="home">← ${t("notesBack")}</button></div>
    <div class="board board-page">${composer("")}<div class="nb-head" id="nb-head">${notesHead()}</div><div class="nb-grid" id="nb-grid">${notesGrid()}</div></div>`;
}

// перерисовать только листки (поле ввода и прокрутка остаются как есть)
function redrawBoard(){
  const g=document.getElementById("nb-grid"); if(!g) return;
  if(view==="notes"){g.innerHTML=notesGrid(); const h=document.getElementById("nb-head"); if(h) h.innerHTML=notesHead()}
  else{const p=S.pages.find(x=>x.id===current); if(p) g.innerHTML=boardGrid(p)}
  fitNotes(g); noteFresh=null;
}
function fitNote(ta){ta.style.height="auto"; ta.style.height=Math.min(ta.scrollHeight+2,ta.classList.contains("nc-h")?400:520)+"px"; ta.classList.toggle("scroll",ta.scrollHeight>520)}
function fitNotes(root=document){root.querySelectorAll("textarea.nc-t,textarea.nc-h").forEach(fitNote)}

function addNote(p,n){
  const list=p?(p.board=p.board||[]):(S.notes=S.notes||[]);
  list.unshift({id:noteId(),at:Date.now(),...n});
  noteFresh=list[0].id; save();
  if(view==="notes"||(view==="page"&&p&&current===p.id)) redrawBoard();
}

document.addEventListener("submit",e=>{
  if(e.target.id!=="nb-new") return;
  e.preventDefault();
  const ta=document.getElementById("nb-in"); if(!ta) return;
  const v=ta.value.trim(); if(!v){ta.focus();return}
  const pid=e.target.dataset.p, p=pid?S.pages.find(x=>x.id===pid):null;
  if(view==="notes"&&notesFilter!=="all") notesFilter="all";
  addNote(p,splitNew(v)); ta.value=""; ta.focus();
});
document.addEventListener("keydown",e=>{
  if(e.target.id==="nb-in"&&e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();document.getElementById("nb-new")?.requestSubmit()}
});
document.addEventListener("input",e=>{
  const ta=e.target; if(ta.dataset?.action!=="note-edit") return;
  const f=findNote(ta.dataset.n); if(!f) return; const n=f.n;
  if(!n.ai&&n.h==null){const {h,b}=noteParts(n); n.h=h; n.t=b}   // своя заметка: заголовок и текст теперь хранятся отдельно
  if(ta.dataset.f==="h"){if(n.ai) n.q=ta.value; else n.h=ta.value} else n.t=ta.value;
  fitNote(ta); save();
});
// листок, в котором стёрли всё, убирается сам
document.addEventListener("focusout",e=>{
  const ta=e.target; if(ta.dataset?.action!=="note-edit") return;
  const f=findNote(ta.dataset.n); if(!f) return; const {h,b}=noteParts(f.n);
  if(h.trim()||b.trim()) return;
  f.list.splice(f.list.indexOf(f.n),1); save(); redrawBoard();
});
function noteAction(a,b){
  if(a==="notes-filter"){notesFilter=b.dataset.f; redrawBoard(); return}
  if(a==="note-go"){current=b.dataset.id;view="page";confirmRemove=false;chatConfirm=false;render();setTimeout(()=>document.getElementById("s-notes")?.scrollIntoView({behavior:"smooth",block:"start"}),60);return}
  const id=b.dataset.n, f=findNote(id); if(!f) return; const n=f.n;
  if(a==="note-color"){
    n.c=((n.c??0)+1)%PAPERS.length; save();
    const card=b.closest(".nc"); PAPERS.forEach(x=>card.classList.remove("nc-"+x)); card.classList.add("nc-"+PAPERS[n.c]);
    return;
  }
  if(a==="note-del"){
    if(noteDelArm!==id){
      noteDelArm=id; b.classList.add("armed"); b.textContent=t("noteDelAsk");
      clearTimeout(noteAction._h); noteAction._h=setTimeout(()=>{if(noteDelArm===id){noteDelArm=null; const x=document.querySelector(`.nc-del[data-n="${CSS.escape(id)}"]`); if(x){x.classList.remove("armed");x.textContent="×"}}},3500);
      return;
    }
    noteDelArm=null;
    const k=f.list.indexOf(n); noteUndo={list:f.list,n,k};
    f.list.splice(k,1); save();
    b.closest(".nc").classList.add("nc-out"); setTimeout(redrawBoard,260);
    undoToast(t("noteGone"),()=>{const u=noteUndo; if(!u) return; u.list.splice(Math.min(u.k,u.list.length),0,u.n); noteFresh=u.n.id; noteUndo=null; save(); redrawBoard()});
  }
}
function undoToast(msg,fn){
  const el=document.getElementById("toast");
  el.innerHTML=`${esc(msg)} <button type="button" class="toast-undo">${esc(t("noteUndo"))}</button>`;
  el.querySelector("button").onclick=()=>{fn(); el.classList.remove("show")};
  el.classList.add("show"); clearTimeout(el._h); el._h=setTimeout(()=>el.classList.remove("show"),5000);
}
