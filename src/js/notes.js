/* =====================================================================
   ДОСКА ЗАМЕТОК: каждая заметка — отдельный листок, приколотый к доске.
   Свои заметки — «от руки» на бумаге с кнопкой; ответы ИИ — вырезка-карточка на скотче.
   Хранятся в p.board: [{id, t, q?, ai?, at, c?}] (c — выбранный цвет бумаги)
   ===================================================================== */
Object.assign(T.ru,{notePin:"Приколоть",noteEmpty:"Здесь появятся твои заметки — каждая на отдельном листке.",noteDel:"Удалить",noteDelAsk:"Удалить?",
  noteColor:"Другой цвет бумаги",noteAI:"из разговора с ИИ",noteCount:n=>`${n} ${n%10===1&&n%100!==11?"листок":n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?"листка":"листков"}`,noteKeys:"Ctrl + Enter — приколоть",noteGone:"Заметка удалена",noteUndo:"Вернуть"});
Object.assign(T.uk,{notePin:"Приколоти",noteEmpty:"Тут з’являтимуться твої нотатки — кожна на окремому аркуші.",noteDel:"Видалити",noteDelAsk:"Видалити?",
  noteColor:"Інший колір паперу",noteAI:"з розмови з ШІ",noteCount:n=>`${n} ${n%10===1&&n%100!==11?"аркуш":n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?"аркуші":"аркушів"}`,noteKeys:"Ctrl + Enter — приколоти",noteGone:"Нотатку видалено",noteUndo:"Повернути"});
Object.assign(T.en,{notePin:"Pin it",noteEmpty:"Your notes will appear here — each on its own sheet.",noteDel:"Delete",noteDelAsk:"Delete?",
  noteColor:"Another paper colour",noteAI:"from the AI conversation",noteCount:n=>`${n} ${n===1?"sheet":"sheets"}`,noteKeys:"Ctrl + Enter to pin",noteGone:"Note deleted",noteUndo:"Undo"});

const PAPERS=["cream","sage","rose","ochre","sky"];
const TILTS=[-1.6,.9,-.7,1.4,-1.1,.5,1.8,-.3];
let noteFresh=null, noteDelArm=null, noteUndo=null;
const nHash=s=>{let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))|0;return Math.abs(h)};
const notePaper=n=>PAPERS[(n.c??(n.ai?3+nHash(n.id)%2:nHash(n.id)%3))%PAPERS.length];
const noteId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

function noteCard(n){
  const h=nHash(n.id), paper=notePaper(n), tilt=TILTS[h%TILTS.length];
  const fix=n.ai?"tape":["pin","pin","clip"][h%3];
  return `<article class="nc nc-${paper}${n.ai?" nc-ai":""}${noteFresh===n.id?" nc-new":""}" style="--tilt:${tilt}deg" data-n="${esc(n.id)}">
    <span class="nc-${fix}" aria-hidden="true"></span>
    ${n.ai&&n.q?`<p class="nc-q">${esc(n.q)}</p>`:""}
    <textarea class="nc-t" data-action="note-edit" data-n="${esc(n.id)}" rows="2" aria-label="${esc(t("notes"))}">${esc(n.t)}</textarea>
    <footer class="nc-foot"><span class="nc-meta">${n.ai?`<b>✦</b> ${t("noteAI")} · `:""}${fmt(n.at)}</span>
      <span class="nc-tools"><button type="button" class="nc-dot" data-action="note-color" data-n="${esc(n.id)}" title="${esc(t("noteColor"))}" aria-label="${esc(t("noteColor"))}"></button><button type="button" class="nc-del${noteDelArm===n.id?" armed":""}" data-action="note-del" data-n="${esc(n.id)}" title="${esc(t("noteDel"))}" aria-label="${esc(t("noteDel"))}">${noteDelArm===n.id?t("noteDelAsk"):"×"}</button></span></footer>
  </article>`;
}
function boardGrid(p){
  const b=p.board||[];
  return b.length?b.map(noteCard).join(""):`<p class="nb-empty">${t("noteEmpty")}</p>`;
}
function notesSection(p,num){
  const n=(p.board||[]).length;
  return `<section class="sec" aria-labelledby="s-notes"><div class="sec-label"><span class="num">${num}</span><h3 id="s-notes">${t("notes")}</h3>${n?`<p class="nb-count">${t("noteCount",n)}</p>`:""}</div>
    <div class="board">
      <form class="nb-new" id="nb-new" data-p="${esc(p.id)}">
        <span class="nc-pin" aria-hidden="true"></span>
        <textarea id="nb-in" data-action="note-new" rows="3" placeholder="${esc(t("notesPh"))}" aria-label="${esc(t("notesPh"))}"></textarea>
        <div class="nb-bar"><span class="hint">${t("noteKeys")}</span><button class="btn" type="submit">${t("notePin")}</button></div>
      </form>
      <div class="nb-grid" id="nb-grid">${boardGrid(p)}</div>
    </div></section>`;
}
// перерисовать только доску (поле ввода и прокрутка остаются как есть)
function redrawBoard(p){
  const g=document.getElementById("nb-grid"); if(!g||!p) return;
  g.innerHTML=boardGrid(p); fitNotes(g);
  const c=document.querySelector("#s-notes")?.parentElement; const n=(p.board||[]).length;
  let el=c?.querySelector(".nb-count");
  if(n){if(!el){el=document.createElement("p");el.className="nb-count";c?.appendChild(el)} el.textContent=t("noteCount",n)} else el?.remove();
  noteFresh=null;
}
function fitNote(ta){ta.style.height="auto"; ta.style.height=Math.min(ta.scrollHeight+2,520)+"px"; ta.classList.toggle("scroll",ta.scrollHeight>520)}
function fitNotes(root=document){root.querySelectorAll("textarea.nc-t").forEach(fitNote)}

function addNote(p,n){
  p.board=p.board||[]; p.board.unshift({id:noteId(),at:Date.now(),...n});
  noteFresh=p.board[0].id; save();
  if(current===p.id) redrawBoard(p);
}

document.addEventListener("submit",e=>{
  if(e.target.id!=="nb-new") return;
  e.preventDefault();
  const p=S.pages.find(x=>x.id===current), ta=document.getElementById("nb-in"); if(!p||!ta) return;
  const v=ta.value.trim(); if(!v){ta.focus();return}
  addNote(p,{t:v}); ta.value=""; ta.focus();
});
document.addEventListener("keydown",e=>{
  if(e.target.id==="nb-in"&&e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();document.getElementById("nb-new")?.requestSubmit()}
});
document.addEventListener("input",e=>{
  const ta=e.target; if(ta.dataset?.action!=="note-edit") return;
  const p=S.pages.find(x=>x.id===current), n=p?.board?.find(x=>x.id===ta.dataset.n); if(!n) return;
  n.t=ta.value; fitNote(ta); save();
});
// пустой листок после редактирования убирается сам
document.addEventListener("focusout",e=>{
  const ta=e.target; if(ta.dataset?.action!=="note-edit"||ta.value.trim()) return;
  const p=S.pages.find(x=>x.id===current); if(!p) return;
  p.board=p.board.filter(x=>x.id!==ta.dataset.n); save(); redrawBoard(p);
});
function noteAction(a,b){
  const p=S.pages.find(x=>x.id===current); if(!p) return;
  const id=b.dataset.n, n=p.board?.find(x=>x.id===id); if(!n) return;
  if(a==="note-color"){
    n.c=(PAPERS.indexOf(notePaper(n))+1)%PAPERS.length; save();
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
    const card=b.closest(".nc"), k=p.board.indexOf(n);
    noteUndo={pid:p.id,n,k};
    p.board.splice(k,1); save();
    card.classList.add("nc-out"); setTimeout(()=>redrawBoard(p),260);
    undoToast(t("noteGone"),()=>{const u=noteUndo; if(!u) return; const q=S.pages.find(x=>x.id===u.pid); if(!q) return;
      q.board.splice(Math.min(u.k,q.board.length),0,u.n); noteFresh=u.n.id; noteUndo=null; save(); if(current===q.id) redrawBoard(q)});
  }
}
function undoToast(msg,fn){
  const el=document.getElementById("toast");
  el.innerHTML=`${esc(msg)} <button type="button" class="toast-undo">${esc(t("noteUndo"))}</button>`;
  el.querySelector("button").onclick=()=>{fn(); el.classList.remove("show")};
  el.classList.add("show"); clearTimeout(el._h); el._h=setTimeout(()=>el.classList.remove("show"),5000);
}
