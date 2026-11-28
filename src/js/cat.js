/* =====================================================================
   КОТ МУРКО — ассистент, который живёт в правой стенке экрана.
   Выглядывает из-за края (уши, глаза, лапки), следит глазами за курсором и моргает.
   Нажмёшь — вылезает и садится на край окошка: можно спросить что угодно, даже не по теме.
   Если картинки помогут (например, сравнить стили), показывает примеры картин:
   свои копии из галереи (работают везде) или иллюстрации статей Википедии.
   ===================================================================== */
Object.assign(T.ru,{catName:"Кот Мурко",catAsk:"Спросить кота Мурко",catPh:"Спроси что угодно…",catSend:"Спросить",catClose:"Спрятать кота",catClear:"Начать заново",
  catHello:"Мур! Я Мурко, живу тут в стенке. Спрашивай что угодно — про художников, книги, музыку или вообще про жизнь. Например: «Чем импрессионизм отличается от реализма?»",
  catThink:"Мурко думает",catSignIn:"Мур! Чтобы поболтать со мной, войди в аккаунт — это бесплатно.",catSleep:"Мурко спит: здесь ИИ недоступен. Загляни в версию сайта с аккаунтом.",catOpen:"Открыть"});
Object.assign(T.uk,{catName:"Кіт Мурко",catAsk:"Запитати кота Мурка",catPh:"Запитай що завгодно…",catSend:"Запитати",catClose:"Сховати кота",catClear:"Почати знову",
  catHello:"Мур! Я Мурко, живу тут у стінці. Питай що завгодно — про художників, книжки, музику чи взагалі про життя. Наприклад: «Чим імпресіонізм відрізняється від реалізму?»",
  catThink:"Мурко думає",catSignIn:"Мур! Щоб побалакати зі мною, увійди в акаунт — це безкоштовно.",catSleep:"Мурко спить: тут ШІ недоступний. Зазирни у версію сайту з акаунтом.",catOpen:"Відкрити"});
Object.assign(T.en,{catName:"Murko the cat",catAsk:"Ask Murko the cat",catPh:"Ask anything…",catSend:"Ask",catClose:"Hide the cat",catClear:"Start over",
  catHello:"Meow! I’m Murko, I live here in the wall. Ask me anything — about painters, books, music or life in general. For example: “How is Impressionism different from Realism?”",
  catThink:"Murko is thinking",catSignIn:"Meow! Sign in to chat with me — it’s free.",catSleep:"Murko is asleep: the AI isn’t available here. Try the version of the site with an account.",catOpen:"Open"});

const CAT_SVG=`<svg class="cat-svg" viewBox="0 0 140 124" aria-hidden="true">
  <g class="cat-ears"><path d="M30 52 L40 10 L66 36 Z" fill="#E48A42"/><path d="M38 44 L43 20 L58 36 Z" fill="#F4B9A6"/>
  <path d="M110 52 L100 10 L74 36 Z" fill="#E48A42"/><path d="M102 44 L97 20 L82 36 Z" fill="#F4B9A6"/></g>
  <ellipse cx="70" cy="72" rx="50" ry="42" fill="#EC9A4E"/>
  <path d="M70 32 v14 M58 35 l3 12 M82 35 l-3 12" stroke="#C96F2C" stroke-width="5" stroke-linecap="round"/>
  <path d="M22 70 h12 M21 80 h11 M118 70 h-12 M119 80 h-11" stroke="#C96F2C" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="70" cy="90" rx="22" ry="15" fill="#F8E7CF"/>
  <g class="cat-eyes"><ellipse cx="52" cy="67" rx="10" ry="11" fill="#FFF9EE"/><ellipse cx="88" cy="67" rx="10" ry="11" fill="#FFF9EE"/>
    <g class="cat-pupils"><ellipse cx="52" cy="68" rx="4.5" ry="7.5" fill="#2A1E14"/><ellipse cx="88" cy="68" rx="4.5" ry="7.5" fill="#2A1E14"/>
    <circle cx="54" cy="64" r="1.8" fill="#fff"/><circle cx="90" cy="64" r="1.8" fill="#fff"/></g></g>
  <path d="M65 82 h10 l-5 6 z" fill="#D9533A"/>
  <path d="M70 88 q-5 7 -11 3 M70 88 q5 7 11 3" stroke="#2A1E14" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M48 89 l-24 -4 M48 93 l-23 3 M92 89 l24 -4 M92 93 l23 3" stroke="#8A5A34" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
  <g class="cat-paws"><ellipse cx="44" cy="116" rx="14" ry="9" fill="#F8E7CF"/><ellipse cx="96" cy="116" rx="14" ry="9" fill="#F8E7CF"/>
  <path d="M39 112 v6 M44 111 v7 M49 112 v6 M91 112 v6 M96 111 v7 M101 112 v6" stroke="#C9A585" stroke-width="1.6" stroke-linecap="round"/></g>
</svg>`;

let catOpen=false, catBusy=false, catErr="";
// свои картины из галерей — их Мурко может показать даже там, где чужие картинки не грузятся (claude.ai)
function catLocalArt(){
  const out={};
  for(const [mid,list] of Object.entries(GALLERY)) for(const g of list){
    const id=g.img.replace(/^.*\//,"").replace(/\.webp$/,"");
    out[id]={src:g.img,t:loc(g.t),y:g.y,who:M[mid]?.[LANG]?.name||"",file:g.src};
  }
  return out;
}
function catPrompt(){
  const art=catLocalArt();
  const list=Object.entries(art).map(([id,a])=>`${id} = ${a.who}, ${a.t} (${a.y})`).join("; ");
  return `You are Murko, a friendly ginger cat who lives in the wall of Folio — an educational site where people learn about painters, writers and composers.
Answer ANY question, even off-topic, kindly, clearly and briefly (usually 60–160 words), in ${LN[LANG]}. You may purr a little, but facts must be accurate; if unsure, say so honestly.
Write plain text. Formatting allowed: only **bold** and lines starting with "- ". Never answer in JSON.
When pictures would really help (comparing styles, showing what to look at), add 2–4 famous artworks as examples: at the very end, one per line, exactly in this form:
[[pic: LOCAL_ID | English Wikipedia article title of the artwork | short caption in ${LN[LANG]}: artist, title, year — what to notice]]
LOCAL_ID is an id from this list if the artwork is there, otherwise "-": ${list}.
If pictures are not needed, add no such lines.`;
}
// ответ: текст + строки [[pic: id | статья | подпись]]; если ИИ всё же ответил JSON — тоже разберём
function catParse(raw){
  let text=String(raw||"").trim(), pics=[];
  if(/^\s*[{\[]/.test(text)){
    try{const o=parseLooseJSON(text); if(o?.text){text=String(o.text); if(Array.isArray(o.images)) pics=o.images.map(x=>({id:x.id,wiki:x.wiki,caption:x.caption}))}}catch{}
    if(/^\s*\{/.test(text)){const m=text.match(/"text"?\s*:?\s*"?([\s\S]*?)"\s*,\s*"images"/); if(m) text=m[1].replace(/\\n/g,"\n").replace(/\\"/g,'"')}
  }
  // картинка встаёт туда, где кот её упомянул: на её месте в тексте — метка ⟦P0⟧, ⟦P1⟧…
  text=text.replace(/\[\[\s*pic\s*:\s*([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\]/gi,(_,id,wiki,cap)=>{
    if(pics.length>=4) return "";
    pics.push({id:id.trim()==="-"?"":id.trim(),wiki:wiki.trim(),caption:cap.trim()}); return `\n⟦P${pics.length-1}⟧\n`});
  if(pics.length&&!/⟦P/.test(text)) text+=pics.map((_,k)=>`\n⟦P${k}⟧`).join("");      // картинки из JSON — в конец
  text=text.replace(/\[\[[^\]]*$/,"").replace(/^[ \t]*[-–•][ \t]*(?=⟦P)/gm,"").replace(/^[ \t]*[-–•][ \t]*$/gm,"").replace(/\n{3,}/g,"\n\n").trim();
  return {text,pics};
}
// картинка для примера: своя копия или иллюстрация статьи Википедии
async function catImage(it,art){
  const a=it?.id&&art[it.id];
  if(a) return {src:a.src,cap:it.caption||`${a.who} — ${a.t}, ${a.y}`,link:/^File:/.test(a.file||"")?COMMONS+encodeURI(a.file.replace(/ /g,"_")):null};
  if(isClaude||!it?.wiki||!window.fetch) return null;
  const title=String(it.wiki).replace(/ /g,"_");
  try{
    const r=await fetch("https://en.wikipedia.org/api/rest_v1/page/summary/"+encodeURIComponent(title));
    if(r.ok){const j=await r.json(), th=j.thumbnail?.source; if(th) return {src:th.replace(/\/(\d+)px-/,"/500px-"),cap:it.caption||j.title,link:j.content_urls?.desktop?.page||null}}
  }catch{}
  // запасной путь — обычный API Википедии
  try{
    const r=await fetch(`https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=500&titles=${encodeURIComponent(title)}`);
    const pg=r.ok?(await r.json())?.query?.pages?.[0]:null, th=pg?.thumbnail?.source;
    if(th) return {src:th,cap:it.caption||pg.title,link:"https://en.wikipedia.org/wiki/"+encodeURIComponent(pg.title.replace(/ /g,"_"))};
  }catch{}
  return null;
}

function catMsgs(){
  const m=S.cat||[];
  const hello=`<div class="cat-msg a"><p>${esc(t("catHello"))}</p></div>`;
  const fig=g=>`<figure><a href="${esc(g.link||g.src)}" target="_blank" rel="noopener"><img src="${esc(g.src)}" alt="${esc(g.cap)}" loading="lazy"></a><figcaption>${esc(g.cap)}</figcaption></figure>`;
  const answer=x=>{
    const parts=String(x.c).split(/⟦P(\d+)⟧/); let html="", group=[];
    const flush=()=>{if(group.length){html+=`<div class="cat-imgs">${group.map(fig).join("")}</div>`; group=[]}};
    parts.forEach((seg,k)=>{if(k%2){const g=x.imgs?.[+seg]; if(g) group.push(g)} else if(seg.trim()){flush(); html+=mdLite(seg.trim())}});
    if(parts.length===1&&x.imgs?.length) group.push(...x.imgs.filter(Boolean));   // старые ответы — картинки в конце
    flush(); return html;
  };
  const body=m.map(x=>x.r==="u"?`<div class="cat-msg u">${esc(x.c)}</div>`:`<div class="cat-msg a">${answer(x)}</div>`).join("");
  const busy=catBusy?`<div class="cat-msg a busy" id="catLive"><span>${t("catThink")}</span><i></i><i></i><i></i></div>`:"";
  const err=catErr?`<div class="cat-msg a err">${esc(catErr)}</div>`:"";
  return hello+body+busy+err;
}
function catPanel(){
  const can=!!sample;
  const gate=can?"":SERVER?.ai&&!ACCOUNT?`<div class="cat-gate"><p>${t("catSignIn")}</p><button class="btn btn-ink" type="button" data-action="acct">${t("signIn")}</button></div>`:`<div class="cat-gate"><p>${t("catSleep")}</p></div>`;
  return `<div class="cat-head"><b>${t("catName")}</b><span>${(S.cat||[]).length?`<button type="button" class="linkbtn" data-action="cat-clear">${t("catClear")}</button>`:""}<button type="button" class="cat-x" data-action="cat-close" aria-label="${esc(t("catClose"))}" title="${esc(t("catClose"))}">×</button></span></div>
    <div class="cat-msgs" id="catMsgs" aria-live="polite">${catMsgs()}</div>
    ${can?`<form class="cat-form" id="catForm"><input id="catIn" autocomplete="off" placeholder="${esc(t("catPh"))}" aria-label="${esc(t("catPh"))}" ${catBusy?"disabled":""}><button class="btn btn-ink" type="submit" ${catBusy?"disabled":""}>${t("catSend")}</button></form>`:gate}`;
}
function renderCat(focus){
  let root=document.getElementById("cat");
  if(!root){
    root=document.createElement("div"); root.id="cat"; document.body.appendChild(root);
    root.innerHTML=`<button type="button" class="cat-peek" data-action="cat-open">${CAT_SVG}</button><div class="cat-win" role="dialog" aria-modal="false"><div class="cat-sit">${CAT_SVG}</div><div class="cat-box" id="catBox"></div></div>`;
  }
  root.classList.toggle("open",catOpen);
  const peek=root.querySelector(".cat-peek"); peek.setAttribute("aria-label",t("catAsk")); peek.title=t("catAsk"); peek.setAttribute("aria-expanded",String(catOpen));
  root.querySelector(".cat-win").setAttribute("aria-label",t("catName"));
  if(catOpen){
    const box=document.getElementById("catBox"), keep=document.getElementById("catIn")?.value||"";
    box.innerHTML=catPanel();
    const inp=document.getElementById("catIn"); if(inp){inp.value=keep; if(focus) inp.focus()}
    const ms=document.getElementById("catMsgs"); if(ms) ms.scrollTop=ms.scrollHeight;
  }
}
async function catAsk(q){
  if(!sample||catBusy) return;
  S.cat=[...(S.cat||[]),{r:"u",c:q,t:Date.now()}].slice(-30); save();
  catBusy=true; catErr=""; renderCat();
  try{
    const hist=S.cat.slice(-10).map(m=>({role:m.r==="u"?"user":"assistant",content:m.c.replace(/⟦P\d+⟧/g,"").trim()}));
    while(hist.length&&hist[0].role!=="user") hist.shift();
    hist[0]={role:"user",content:catPrompt()+"\n\nQuestion: "+hist[0].content};
    const r=await sample(hist,{modelTier:"default",cache:false,onText:({text})=>{
      const el=document.getElementById("catLive"); if(!el) return;
      const tx=catParse(text).text.replace(/⟦P\d+⟧/g,""); if(tx&&!/^\s*[{\[]/.test(text)){el.classList.remove("busy");el.innerHTML=mdLite(tx);const ms=document.getElementById("catMsgs"); if(ms) ms.scrollTop=ms.scrollHeight}
    }});
    const {text,pics}=catParse(r?.text);
    const art=catLocalArt();
    const imgs=await Promise.all(pics.map(it=>catImage(it,art)));     // по порядку меток; не нашлась — null
    if(text.replace(/⟦P\d+⟧/g,"").trim()) S.cat=[...S.cat,{r:"a",c:text,imgs,t:Date.now()}].slice(-30); else catErr=t("tFail");
    save();
  }catch(e){catErr=aiErr(e)}
  finally{catBusy=false; if(catOpen) renderCat(true)}
}
document.addEventListener("click",e=>{
  const a=e.target.closest("[data-action]")?.dataset.action;
  if(a==="cat-open"){catOpen=true; renderCat(true)}
  else if(a==="cat-close"){catOpen=false; renderCat(); document.querySelector(".cat-peek")?.focus()}
  else if(a==="cat-clear"){S.cat=[]; catErr=""; save(); renderCat(true)}
});
document.addEventListener("submit",e=>{
  if(e.target.id!=="catForm") return;
  e.preventDefault();
  const inp=document.getElementById("catIn"), q=inp?.value.trim(); if(!q) return;
  inp.value=""; catAsk(q);
});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&catOpen&&document.getElementById("cat")?.contains(document.activeElement)){catOpen=false;renderCat();document.querySelector(".cat-peek")?.focus()}});
// глаза следят за курсором
document.addEventListener("pointermove",e=>{
  if(e.pointerType!=="mouse") return;
  for(const svg of document.querySelectorAll("#cat .cat-svg")){
    const r=svg.getBoundingClientRect(); if(!r.width) continue;
    // направление на курсор — в координатах самого рисунка (кот в стенке повёрнут)
    const m=svg.getScreenCTM(); if(!m) continue;
    const v=new DOMPoint(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2),0,0).matrixTransform(m.inverse());
    const d=Math.hypot(v.x,v.y)||1, k=Math.min(4,d/40);
    const pp=svg.querySelector(".cat-pupils"); if(pp) pp.setAttribute("transform",`translate(${(v.x/d*k).toFixed(1)} ${(v.y/d*k).toFixed(1)})`);
  }
},{passive:true});
