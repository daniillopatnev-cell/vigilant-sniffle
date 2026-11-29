/* =====================================================================
   ОТРИСОВКА
   ===================================================================== */
function renderChrome(){
  document.documentElement.lang=LANG;
  document.getElementById("tagline").textContent=t("tagline");
  document.getElementById("nav").innerHTML=[["home","navHome"],["library","navLibrary"],["notes","navNotes"],["history","navHistory"]].map(([v,k])=>
    `<button data-action="nav" data-view="${v}" aria-current="${v===view||(view==="page"&&v==="home")}">${t(k)}</button>`).join("");
  const langs=document.getElementById("langs");
  langs.setAttribute("aria-label",t("langLabel"));
  langs.innerHTML=Object.entries(LANGS).map(([k,l])=>`<button data-action="lang" data-lang="${k}" aria-pressed="${k===LANG}" lang="${k}">${l}</button>`).join("");
  const tb=document.getElementById("themeBtn"); tb.setAttribute("aria-label",t("theme")); tb.title=t("theme");
  const set=(id,k)=>document.getElementById(id).textContent=t(k);
  set("m-eyebrow","mEyebrow");set("mtitle","mTitle");set("m-label","mLabel");set("m-cancel","cancel");set("m-create","mCreate");set("m-ai","mAI");
  document.getElementById("mname").placeholder=t("mPh");
  document.getElementById("mhint").textContent=t(isClaude?(sample?"mHint":"mHintNoAI"):"mHintWiki");
  document.getElementById("acctSlot").innerHTML=acctButton();
  renderModalFilters();
  renderCat();
}

/* ---------- поиск по коллекции: прячет карточки без перерисовки страницы ---------- */
let qfilter="";
function allNames(p){
  if(M[p.id]) return Object.keys(LANGS).map(l=>M[p.id][l].name).join(" ");
  return [p.custom.seedName,...Object.values(p.custom.i18n||{}).map(x=>x?.name)].filter(Boolean).join(" ");
}
function applySearch(){
  const q=norm(qfilter); let shown=0, cards=document.querySelectorAll(".cards .card[data-names]");
  cards.forEach(c=>{const ok=!q||norm(c.dataset.names).includes(q)||c.dataset.names.toLowerCase().split(/\s+/).some(w=>norm(w).startsWith(q)); c.hidden=!ok; if(ok)shown++});
  const none=document.getElementById("qnone"); if(none) none.hidden=!(q&&cards.length&&!shown);
}
document.addEventListener("input",e=>{if(e.target.id==="qsearch"){qfilter=e.target.value;applySearch()}});

/* фрагменты композитора: готовые, подбираются ИИ прямо сейчас, недоступны из-за авторского права или не получились */
// запрос для поиска записи: по-английски, если есть английская версия страницы
function workQuery(p,i,k,tt){
  const en=M[p.id]?.en||p.custom?.i18n?.en, who=en?.name||catalogOf(p)?.en||i.name;
  const w=en?.works?.[k]; return who+" "+(w?wk(w)[1]:tt);
}
// работы мастера: галерея (если есть картинки), под ней — остальные работы списком; у работы без картинки — «Посмотреть»
const artLink=q=>"https://artsandculture.google.com/search?q="+encodeURIComponent(q);
const wikiSearch=q=>`https://${LANG}.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`;
const WTONES=["#6E3A2C","#2F4858","#7A5C36","#3F5136","#57405C","#8A4F2A","#34495E","#6B4E3D"];
// где посмотреть работу без изображения: в коллекциях музеев и в статье Википедии
const viewLinks=(p,i,k,tt)=>`<span class="wlinks"><a class="yt inline" href="${artLink(workQuery(p,i,k,tt))}" target="_blank" rel="noopener">Google Arts &amp; Culture ↗</a><a class="yt inline" href="${wikiSearch(i.name+" "+tt)}" target="_blank" rel="noopener">${t("wikiShort")} ↗</a></span>`;
function worksBody(p,i){
  const g=galItems(p.id), shown=new Set(g.map(w=>w.file).filter(Boolean));
  const all=i.works.map((w,k)=>({w,k}));
  const list=items=>`<ol class="works">${items.map(({w,k})=>{const [y,tt,n]=wk(w);return `<li><span class="y">${esc(y)}</span><div><div class="t">${esc(tt)}</div>${w?.to?`<div class="to">${esc(w.to)}</div>`:""}${n?`<div class="n">${esc(n)}</div>`:""}${
    i.disc==="music"?(workRecHTML(p,k)||`<a class="yt inline" href="${ytLink(workQuery(p,i,k,w?.to||tt))}" target="_blank" rel="noopener">${t("listenFull")}</a>`)
    :i.disc==="art"?viewLinks(p,i,k,w?.to||tt):""}</div></li>`}).join("")}</ol>`;
  // работы художника без изображений — карточками-«рамками» с названием, годом и ссылками
  const cards=items=>`<div class="wcards">${items.map(({w,k})=>{const [y,tt,n]=wk(w);return `<article class="wcard">
    <div class="wtile" style="--c:${WTONES[k%WTONES.length]}"><span class="wy">${esc(y)}</span><span class="wt">${esc(tt)}</span><span class="wc" title="${esc(t("noImagesNote"))}">©</span></div>
    <div class="wbody">${w?.to?`<p class="to">${esc(w.to)}</p>`:""}${n?`<p class="n">${esc(n)}</p>`:""}${viewLinks(p,i,k,w?.to||tt)}</div></article>`}).join("")}</div>`;
  if(g.length){
    // у Фриды Кало в галерее — свободные картины, а остальные её работы ещё под авторским правом: карточками со ссылками
    if(p.id==="kahlo"){
      const have=new Set(g.map(w=>loc(w.t)));
      const rest=all.filter(({w})=>!have.has(wk(w)[1]));
      return galleryHTML(p.id)+(rest.length?`<h4 class="flabel more-works">${t("moreWorks")}</h4>${cards(rest)}`:"")+`<p class="gal-note" style="margin-top:12px">${t("kahloNote")}</p>`;
    }
    const rest=GALLERY[p.id]?[]:all.filter(({w})=>!(w&&!Array.isArray(w)&&shown.has(w.img)));
    return galleryHTML(p.id)+(rest.length?`<h4 class="flabel more-works">${t("moreWorks")}</h4>${list(rest)}`:"");
  }
  const note=i.disc==="art"&&i.works.length?`<p class="gal-note" style="margin-top:12px">${t(p.id==="kahlo"?"kahloNote":"noImagesNote")}</p>`:"";
  return `${i.disc==="music"?musicBlock(p):""}${!i.works.length&&i.wiki?`<p class="gal-note">${t("worksWiki")} <a href="${esc(i.wiki.url)}" target="_blank" rel="noopener">${t("wikiMore")}</a></p>`:""}${i.disc==="art"&&all.length?cards(all):list(all)}${note}`;
}
function musicBlock(p){
  const tk=trackKey(p); if(tk) return tracksHTML(tk);
  const c=p.custom; if(!c) return "";
  const head=`<div class="listen"><h4 class="flabel">${t("listen")}</h4>`;
  if(musicBusy.has(p.id)) return head+`<div class="track loadingrow"><span class="play loading" aria-hidden="true"></span><div class="tinfo"><b>${t("musicBusy")}</b><span>${t("musicBusySub")}</span></div></div></div>`;
  if(c.music==="copyright") return head+`<p class="gal-note">${t("musicCopyright")}</p></div>`;
  if(!c.music&&!c.tracks&&sample&&!isClaude&&info(p).ready) return head+`<button class="btn btn-line" type="button" data-action="music-retry" style="align-self:flex-start">${t("musicAI")}</button></div>`;
  if(c.music==="error"||c.music==="none") return head+`<p class="gal-note">${t(c.music==="error"?"musicErr":"musicNone")}</p>${sample?`<button class="btn btn-line" type="button" data-action="music-retry" style="align-self:flex-start">${t("termRetry")}</button>`:""}</div>`;
  return "";
}

function render(keepScroll){
  renderChrome();
  const app=document.getElementById("app"), y=scrollY;
  // поле, в котором сейчас печатают (новая заметка или листок на доске), после перерисовки остаётся в фокусе
  const ae=document.activeElement, ta=/^note-(new|edit)$/.test(ae?.dataset?.action||"")?ae:null;
  const sel=ta?[ta.selectionStart,ta.selectionEnd]:null, taSel=ta?(ta.id?"#"+ta.id:`textarea[data-n="${CSS.escape(ta.dataset.n)}"][data-f="${ta.dataset.f}"]`):null, taVal=ta?.id?ta.value:null;
  if(view==="page") app.innerHTML=pageView();
  else if(view==="history") app.innerHTML=historyView();
  else if(view==="library") app.innerHTML=libraryView();
  else if(view==="notes") app.innerHTML=notesView();
  else app.innerHTML=homeView();
  scrollTo({top:keepScroll?y:0});
  scrollMsgs();
  applySearch();
  paintAll(); // музыка играет дальше при переходах — обновить её кнопки на новой странице
  if(view==="page"){const p=S.pages.find(x=>x.id===current); const tk=p&&trackKey(p); if(tk) warmUp(tk); if(p?.custom){if(isClaude||info(p).ready) findPhoto(p.id); if(!info(p).ready) buildFromWiki(p.id); if(p.custom.disc==="music") loadRecs(p)} if(p&&(M[p.id]?.disc==="music"||p.custom?.disc==="music")) loadWorkRecs(p)}
  if(view==="page"||view==="notes") fitNotes(app);
  syncURL();
  if(sel){const n=app.querySelector(taSel);if(n){if(taVal!=null)n.value=taVal;n.focus();n.setSelectionRange(...sel)}}
}

function aiCard(){
  if(aiSug==="loading") return `<div class="ai thinking"><span class="tag"><span class="dot"></span>${t("aiThinking")}</span><div class="skel" style="width:70%;height:26px"></div><div class="skel"></div><div class="skel" style="width:85%"></div></div>`;
  if(aiSug) return `<div class="ai">
      <span class="tag"><span class="dot"></span>${t("aiSuggests")}</span>
      <h3>${esc(aiSug.name)}</h3>
      <p>${t("disc_"+aiSug.disc)}</p>
      ${aiSug.why?`<p class="why">${esc(aiSug.why)}</p>`:""}
      <div class="btns">
        <button class="btn btn-accent" data-action="adopt-ai">${t("createPage")}</button>
        <button class="btn btn-ghost" data-action="ask-ai">${t("another")}</button>
      </div></div>`;
  const s=suggestion();
  if(s){const i=info({id:s.id});return `<div class="ai">
      <span class="tag"><span class="dot"></span>${t("aiSuggests")}</span>
      ${cover({id:s.id})}
      <div class="who">${(ph=>ph?`<span class="av"><img src="${esc(ph.src)}" alt="${esc(i.name)}" loading="lazy"${ph.pos?` style="object-position:${ph.pos}"`:""}></span>`:"")(photoOf(s.id))}<h3>${esc(i.name)}</h3></div>
      <p>${t("disc_"+i.disc)} · ${esc(i.country)} · ${esc(i.years)}</p>
      <p>${termButton(i)}</p>
      <p class="why">${esc(s.why)}</p>
      <div class="btns">
        <button class="btn btn-accent" data-action="adopt" data-id="${s.id}">${t("createPage")}</button>
        <button class="btn btn-ghost" data-action="next">${t("another")}</button>
        ${sample?`<button class="btn btn-ghost" data-action="ask-ai">${t("someoneNew")}</button>`:""}
      </div></div>`}
  return `<div class="ai"><span class="tag"><span class="dot"></span>${t("aiName")}</span><h3>${t("doneTitle")}</h3>
    <p>${t(sample?"doneAI":"doneNoAI")}</p>
    ${sample?`<div class="btns"><button class="btn btn-accent" data-action="ask-ai">${t("suggestMaster")}</button></div>`:""}</div>`;
}

function evText(h){
  if(h.text) return h.text;
  const n=h.id?nameOf(h.id,h.name):h.name;
  switch(h.ev){
    case "add":return t("evAdd",n); case "aiSuggest":return t("evAiSuggest",n); case "aiBuilt":return t("evAiBuilt",n);
    case "study":return t("evStudy",n,t("part_"+h.k)); case "full":return t("evFull",n); case "removed":return t("evRemoved",n);
    case "more":return t("evMore",n,h.k); case "starter":return t("evStarter",nameOf("monet"),nameOf("bach"));
    case "term":return t("evTerm",termName(h.key,h.label)); case "chat":return t("evChat",n); default:return "";
  }
}

function homeView(){
  const studied=S.pages.filter(p=>pct(p)===100).length;
  const days=new Set(S.history.map(h=>new Date(h.t).toDateString())).size;
  const inDisc=S.pages.filter(p=>filter==="all"||info(p).disc===filter);
  const gmap=new Map(); inDisc.forEach(p=>{const i=info(p);if(i.term&&!gmap.has(i.term))gmap.set(i.term,i.movement||genreName(i.term))});
  if(gfilter&&!gmap.has(gfilter)) gfilter=null;
  const glist=sortGenres([...gmap.keys()]);
  const list=inDisc.filter(p=>!gfilter||info(p).term===gfilter);
  const recent=[...S.history].reverse().slice(0,5);
  return `
  ${bannerKey?`<p class="banner">${esc(t(bannerKey))}</p>`:""}
  <section class="hero">
    <div>
      <span class="eyebrow">${t("eyebrow")}</span>
      <h1>${t("h1a")} <em>${t("h1b")}</em></h1>
    </div>
    <div class="stats" role="list">
      <div class="stat" role="listitem"><b>${S.pages.length}</b><span>${t("statPages")}</span></div>
      <div class="stat" role="listitem"><b>${studied}</b><span>${t("statDone")}</span></div>
      <div class="stat" role="listitem"><b>${days}</b><span>${t("statDays")}</span></div>
    </div>
  </section>
  <div class="grid-main">
    <section aria-labelledby="col">
      <div class="row">
        <h2 id="col">${t("collection")}</h2>
        <div class="chips" role="group">
          ${[["all","all"],["art","disc_art"],["lit","disc_lit"],["music","disc_music"]].map(([k,l])=>`<button class="chip" data-action="filter" data-f="${k}" aria-pressed="${filter===k}">${t(l)}</button>`).join("")}
        </div>
      </div>
      ${glist.length>1?`<div class="subfilter" role="group" aria-label="${t("movement")}"><span class="flabel">${t("movement")}</span>
        <button class="chip sm" data-action="gfilter" data-g="" aria-pressed="${!gfilter}">${t("all")}</button>
        ${glist.map(g=>`<button class="chip sm" data-action="gfilter" data-g="${esc(g)}" aria-pressed="${g===gfilter}">${esc(gmap.get(g))}</button>`).join("")}</div>`:""}
      ${S.pages.length>=6?`<div class="qrow"><input class="qsearch" id="qsearch" type="search" autocomplete="off" placeholder="${esc(t("searchPh"))}" aria-label="${esc(t("searchPh"))}" value="${esc(qfilter)}"><span class="qnone" id="qnone" hidden>${t("searchNone")}</span></div>`:""}
      <div class="cards">
        <button class="card add" data-action="open"><span class="plus" aria-hidden="true">+</span><strong>${t("newPage")}</strong><span>${t("newPageSub")}</span></button>
        ${list.map(p=>{const i=info(p),v=pct(p),busy=[...generating].some(k=>k.startsWith(p.id+":"));return `
        <div class="card" role="button" tabindex="0" data-action="openpage" data-id="${esc(p.id)}" data-names="${esc(allNames(p))}">
          <div class="cvwrap">${cover(p)}${avatar(p.id)}</div>
          <div class="body">
            <span class="disc">${t("disc_"+i.disc)}</span>
            <span class="name">${esc(i.name)}</span>
            <span class="meta">${hasContent(p)?esc(i.years)+(i.movement?" · ":"")+termButton(i,"span"):esc(busy?t("aiBuilding"):t("draft"))}</span>
            <span class="prog${v===100?" done":""}" role="progressbar" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(t("progress"))}"><span class="pbar"><span class="pfill" style="width:${v}%"></span></span>${v===100?`<b>✓ ${t("studiedMark")}</b>`:`${v}%`}</span>
          </div>
        </div>`}).join("")}
      </div>
      ${S.pages.length===0?`<p class="empty" style="margin-top:14px">${t("emptyCollection")}</p>`:list.length===0?`<p class="empty" style="margin-top:14px">${t("emptyFilter")}</p>`:""}
    </section>
    <aside class="side">
      ${aiCard()}
      <div class="mini">
        <h4>${t("recent")}</h4>
        ${recent.length?`<ul class="log">${recent.map(h=>`<li><time>${fmt(h.t)}</time><span>${esc(evText(h))}</span></li>`).join("")}</ul>
        <button class="btn btn-line" style="margin-top:14px;width:100%" data-action="nav" data-view="history">${t("allHistory")}</button>`
        :`<p class="mhint">${t("recentEmpty")}</p>`}
      </div>
    </aside>
  </div>`;
}

function section(n,title,key,p,body){
  const done=p.read[key];
  return `<section class="sec" aria-labelledby="s-${key}">
    <div class="sec-label"><span class="num">${n}</span><h3 id="s-${key}">${title}</h3>
      <button class="check" data-action="read" data-k="${key}" aria-pressed="${done}"><span class="box">✓</span>${done?t("studied"):t("markRead")}</button>
    </div><div>${body}</div></section>`;
}

function pageView(){
  const p=S.pages.find(x=>x.id===current); if(!p){view="home";return homeView()}
  const i=info(p), v=pct(p);
  const head=`<button class="back" data-action="nav" data-view="home">${t("back")}</button>
  <section class="mhead">
    <span class="eyebrow">${t("disc_"+i.disc)}${i.country?" · "+esc(i.country):""}${i.years?" · "+esc(i.years):""}</span>
    <div class="mtop">${portraitFig(p.id,i)}<div><h1 class="name">${esc(i.name)}</h1>${i.movement?`<div class="movement">${termButton(i)}</div>`:""}</div></div>
    ${cover(p)}
    <div class="actions"><span class="progress-pill"><span class="prog inline${v===100?" done":""}"><span class="pbar"><span class="pfill" style="width:${v}%"></span></span>${v===100?`<b>✓ ${t("studiedMark")}</b>`:`<b style="color:var(--ink)">${v}%</b>`}</span> · ${t("added")} ${fmt(p.addedAt)}</span>
      ${confirmRemove?`<span class="confirm">${t("removeAsk")} <button class="btn btn-ink" data-action="remove-yes">${t("removeYes")}</button><button class="btn btn-line" data-action="remove-no">${t("cancel")}</button></span>`
        :`<button class="btn btn-line" data-action="remove">${t("remove")}</button>`}</div>
  </section>`;
  // номера разделов идут по порядку, раздел «Читать» есть только у писателей
  const ROMAN=["I","II","III","IV","V","VI","VII"]; let secN=0; const num=()=>ROMAN[secN++];
  const readSec=()=>{const body=textsHTML(p,i); return body?`<section class="sec" aria-labelledby="s-read"><div class="sec-label"><span class="num">${num()}</span><h3 id="s-read">${t("readSection")}</h3></div><div>${body}</div></section>`:""};
  const notes=()=>notesSection(p,num());
  if(!i.ready){
    const busy=generating.has(p.id+":"+LANG), err=p.custom.err?.[LANG];
    const body=wikiBusy.has(p.id)?`<div class="draft busy">${t(isClaude?"buildBusy":"wikiBusy",i.name)}</div>`:busy?`<div class="draft busy">${esc(t("buildBusy",i.name))}</div>`
      :!isClaude?`<div class="draft">${esc(err||t("wikiBusy"))}
        <div class="btns"><button class="btn btn-ink" data-action="wiki-retry">${t("wikiRetry")}</button>${sample?`<button class="btn btn-line" data-action="build">${t("buildAI")}</button>`:""}</div></div>`
      :`<div class="draft">${esc(err||t("notBuilt",i.name))}
        ${sample?`<button class="btn btn-ink" data-action="build">${t("buildBtn")}</button>`:`<span>${t("noAIhere")}</span>`}</div>`;
    const mb=i.disc==="music"?musicBlock(p):"";
    return head+`<div class="sections"><section class="sec"><div class="sec-label"><span class="num">${num()}</span><h3>${t("materials")}</h3></div><div>${body}${mb?`<div style="margin-top:22px">${mb}</div>`:""}</div></section>${readSec()}${notes()}</div>`;
  }
  const facts=[...i.facts,...(p.extra?.[LANG]||[])];
  return head+`<div class="sections">
    ${section(num(),t("bio"),"bio",p,`<div class="bio">${(p.custom?wbCleanBio(i.bio):i.bio).map(x=>`<p>${esc(x)}</p>`).join("")}</div>${i.wiki?`<p class="gal-note" style="margin-top:10px">${i.wiki.lang!==LANG?esc(t("wikiLangNote",i.wiki.lang))+" ":""}${t(i.src==="wiki"?"srcData":"wikiSrc")} · <a href="${esc(i.wiki.url)}" target="_blank" rel="noopener">${t("wikiMore")}</a></p>`:""}`)}
    ${section(num(),galItems(p.id).length?t("gallery"):t("works_"+i.disc),"works",p,worksBody(p,i))}
    ${readSec()}
    ${!facts.length&&!sample?"":section(num(),t("facts"),"facts",p,`<div class="facts">${facts.map((f,k)=>`<div class="fact"><b>${String(k+1).padStart(2,"0")}</b>${esc(f)}</div>`).join("")}</div>
      ${sample?`<button class="btn btn-line more" data-action="more" ${moreBusy.has(p.id)?"disabled":""}>${moreBusy.has(p.id)?t("moreBusy"):t("moreFacts")}</button>`:""}`)}
    ${notes()}
    <section class="sec" aria-labelledby="s-chat"><div class="sec-label"><span class="num">${num()}</span><h3 id="s-chat">${t("chatTitle")}</h3></div><div>${chatHTML(p,i)}</div></section></div>`;
}

function historyView(){
  const items=[...S.history].reverse();
  return `<section class="hero" style="grid-template-columns:minmax(0,1fr)"><div><span class="eyebrow">${t("histEyebrow")}</span><h1>${t("histA")} <em>${t("histB")}</em></h1></div></section>
  ${items.length?`<ol class="timeline">${items.map(h=>`<li class="${esc(h.type)}"><time>${new Date(h.t).toLocaleDateString(LOCALE[LANG],{day:"numeric",month:"long",year:"numeric"})}</time><p>${esc(evText(h))}</p></li>`).join("")}</ol>`:`<p class="empty" style="margin:28px 0">${t("histEmpty")}</p>`}`;
}

/* ---------- словарная статья о направлении ---------- */
function renderDrawer(){
  const d=document.getElementById("drawer"), scrim=document.getElementById("scrim");
  if(!termOpen){d.classList.remove("open");scrim.classList.remove("open");return}
  const {key,label,disc}=termOpen;
  const builtin=TERMS[key]?{...TERMS[key][LANG],...(TX[key]?.[LANG]||{})}:null, gen=S.terms[key]?.[LANG], art=builtin||gen;
  const k=key+":"+LANG, busy=termBusy.has(k), err=termErr[k];
  const icon=ICONS[key]||ICONS[TERMS[key]?.disc||disc]||ICONS.art;
  const area=TERMS[key]?.disc||disc;
  const ownNames=new Map(Object.keys(M).map(id=>[M[id][LANG].name,id]));
  let body;
  if(art){
    const img=TX[key]?.img&&!MISSING.has(TX[key].img)?TX[key].img:null, gi=img&&Object.values(GALLERY).flat().find(w=>w.img===img);
    const list=(arr,cls)=>`<ul class="${cls}">${arr.map(x=>`<li><span>${esc(x)}</span></li>`).join("")}</ul>`;
    body=`${img?`<figure class="dimg"><img src="${img}" alt="${esc(gi?loc(gi.t):"")}">${gi?`<figcaption>${esc(loc(gi.t))}, ${esc(loc(gi.y))}</figcaption>`:""}</figure>`:""}
      <p class="def">${esc(art.def)}</p>
      ${art.origin?`<div class="dsec"><h4>${t("origin")}</h4><p>${esc(art.origin)}</p></div>`:""}
      ${art.traits?.length?`<div class="dsec"><h4>${t("traits")}</h4>${list(art.traits,"traits")}</div>`:""}
      ${art.recognize?.length?`<div class="dsec"><h4>${t("recognize")}</h4>${list(art.recognize,"recog")}</div>`:""}
      ${art.works?.length?`<div class="dsec"><h4>${t("keyWorks")}</h4><ul class="kworks">${art.works.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`:""}
      ${art.before||art.after?`<div class="dsec"><h4>${t("beforeAfter")}</h4><div class="befaft">${art.before?`<div><b>← ${t("before")}</b>${esc(art.before)}</div>`:""}${art.after?`<div><b>${t("after")} →</b>${esc(art.after)}</div>`:""}</div></div>`:""}
      ${art.fact?`<div class="dfact"><b>${t("fact")}</b>${esc(art.fact)}</div>`:""}
      ${art.people?.length?`<div class="dsec"><h4>${t("people")}</h4><div class="people">${art.people.map(n=>`<button class="chip person" type="button" data-action="person" data-name="${esc(n)}" data-disc="${esc(area||"")}">${esc(n)} →</button>`).join("")}</div>
        <p class="dnote">${t("peopleHint")}</p></div>`:""}
      ${!builtin?`<p class="dnote">${t("termByAI")}</p>`:""}`;
  }else if(busy){
    body=`<p class="dnote">${t("termLoading")}</p><div style="display:grid;gap:10px">${'<div class="skel light"></div>'.repeat(4)}</div>`;
  }else if(err){
    body=`<p class="def">${esc(err)}</p>${sample?`<div><button class="btn btn-ink" data-action="term-retry">${t("termRetry")}</button></div>`:""}`;
  }else{
    body=`<p class="def">${t("termNoAI")}</p>`;
  }
  d.innerHTML=`<div class="dtop"><div class="ticon">${icon}</div><button class="dclose" data-action="term-close" aria-label="${t("close")}">×</button></div>
    <div><span class="eyebrow">${t("movement")}${area?" · "+t("disc_"+area):""}</span>
      <h2 id="dtitle">${esc(art?.name||label)}</h2>
      ${art?.period?`<div class="period">${t("period")}: ${esc(art.period)}</div>`:""}</div>
    ${body}`;
  d.classList.add("open"); scrim.classList.add("open");
  if(!art&&!busy&&!err&&sample) buildTerm(key,label,area);
}
function openTerm(key,label,disc){
  termOpen={key,label,disc};
  if(!S.seenTerms[key]){S.seenTerms[key]=1;log("term",{key,label});save()}
  renderDrawer();
  document.querySelector("#drawer .dclose")?.focus();
}
function closeTerm(){termOpen=null;renderDrawer()}



