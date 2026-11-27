/* =====================================================================
   ЧТЕНИЕ ПРОИЗВЕДЕНИЙ И ПРЕДСТАВИТЕЛИ НАПРАВЛЕНИЙ
   ===================================================================== */
Object.assign(T.ru,{readSection:"Читать",textLang_de:"на немецком",langName_uk:"Украинский",langName_ru:"Русский",langName_en:"Английский",langName_de:"Немецкий",navLibrary:"Библиотека",libEyebrow:"Библиотека · только общественное достояние",libA:"Самые известные",libB:"стихи и отрывки",libAll:"Все языки",libAuthor:"Страница автора →",libNote:"Тексты на языке оригинала, в общественном достоянии. Список будет пополняться.",read:"Читать",readWs:"Ещё произведения на Викитеке ↗",readWsOnly:"Читать произведения на Викитеке ↗",readCopyright:"Тексты этого автора ещё защищены авторским правом, поэтому полностью их на сайте нет.",
  textLang_uk:"на украинском",textLang_ru:"на русском",textLang_en:"на английском",translatedBy:n=>`перевод: ${n}`,pdText:"Текст в общественном достоянии.",
  fontBigger:"Крупнее",fontSmaller:"Мельче",prevText:"← Предыдущее",nextText:"Следующее →",closeReader:"Закрыть",readMin:n=>`≈ ${n} мин`,linesN:n=>`${n} строк`,
  peopleHint:"Нажми на имя — откроется страница мастера: из подборки сразу, остальные соберёт ИИ.",pcBuilt:"Есть в стартовой подборке",pcOwned:"Уже в твоей коллекции",pcCatalog:"Страницу соберёт ИИ",pcNew:"Новая страница",pcOpen:"Открыть страницу →"});
Object.assign(T.uk,{readSection:"Читати",textLang_de:"німецькою",langName_uk:"Українська",langName_ru:"Російська",langName_en:"Англійська",langName_de:"Німецька",navLibrary:"Бібліотека",libEyebrow:"Бібліотека · лише суспільне надбання",libA:"Найвідоміші",libB:"вірші та уривки",libAll:"Усі мови",libAuthor:"Сторінка автора →",libNote:"Тексти мовою оригіналу, у суспільному надбанні. Список поповнюватиметься.",read:"Читати",readWs:"Більше творів у Вікіджерелах ↗",readWsOnly:"Читати твори у Вікіджерелах ↗",readCopyright:"Тексти цього автора ще захищені авторським правом, тому повністю їх на сайті немає.",
  textLang_uk:"українською",textLang_ru:"російською",textLang_en:"англійською",translatedBy:n=>`переклад: ${n}`,pdText:"Текст у суспільному надбанні.",
  fontBigger:"Більший шрифт",fontSmaller:"Менший шрифт",prevText:"← Попередній",nextText:"Наступний →",closeReader:"Закрити",readMin:n=>`≈ ${n} хв`,linesN:n=>`${n} рядків`,
  peopleHint:"Натисни на ім’я — відкриється сторінка майстра: зі стартової добірки одразу, інших збере ШІ.",pcBuilt:"Є в стартовій добірці",pcOwned:"Уже в твоїй колекції",pcCatalog:"Сторінку збере ШІ",pcNew:"Нова сторінка",pcOpen:"Відкрити сторінку →"});
Object.assign(T.en,{readSection:"Read",textLang_de:"in German",langName_uk:"Ukrainian",langName_ru:"Russian",langName_en:"English",langName_de:"German",navLibrary:"Library",libEyebrow:"Library · public domain only",libA:"The most famous",libB:"poems and passages",libAll:"All languages",libAuthor:"Author’s page →",libNote:"Texts in the original language, in the public domain. The list will keep growing.",read:"Read",readWs:"More works on Wikisource ↗",readWsOnly:"Read works on Wikisource ↗",readCopyright:"This author’s texts are still under copyright, so the full texts aren’t on the site.",
  textLang_uk:"in Ukrainian",textLang_ru:"in Russian",textLang_en:"in English",translatedBy:n=>`translated by ${n}`,pdText:"This text is in the public domain.",
  fontBigger:"Larger text",fontSmaller:"Smaller text",prevText:"← Previous",nextText:"Next →",closeReader:"Close",readMin:n=>`≈ ${n} min`,linesN:n=>`${n} lines`,
  peopleHint:"Click a name to open that master’s page: starter masters open right away, the AI compiles the rest.",pcBuilt:"In the starter collection",pcOwned:"Already in your collection",pcCatalog:"The AI will compile the page",pcNew:"New page",pcOpen:"Open page →"});

/* ---------- тексты автора: встроенный мастер (по id) или поэт из каталога (по slug английского имени) ---------- */
function textsKey(p){ if(TEXTS[p.id]) return p.id; const c=catalogOf(p); const k=c&&catSlug(c.en); return k&&TEXTS[k]?k:null }
function authorName(key){ return M[key]?.[LANG]?.name||CATALOG.find(c=>catSlug(c.en)===key)?.[LANG]||key }
function textsHTML(p,i){
  if(i.disc!=="lit") return "";
  const key=textsKey(p), list=key&&TEXTS[key], wsLang=list?.[0]?.lang||LANG, ws=`<a class="yt" href="${WISO(wsLang,i.name,p)}" target="_blank" rel="noopener">`;
  if(TEXTS_COPYRIGHT[p.id]) return `<p class="gal-note">${t("readCopyright")}</p>`;
  if(!list) return `${ws}${t("readWsOnly")}</a>`;
  return `<div class="rcards">${list.map((x,k)=>rcard(key,x,k)).join("")}</div>
    <p class="gal-note" style="margin-top:10px">${t("pdText")} ${ws}${t("readWs")}</a></p>`;
}
function rcard(key,x,k){
  const first=x.body.split("\n").find(l=>l.trim())||"", size=x.prose?t("readMin",Math.max(1,Math.round(x.body.split(/\s+/).length/180))):t("linesN",x.body.split("\n").filter(l=>l.trim()).length);
  return `<button class="rcard" type="button" data-action="read-open" data-key="${esc(key)}" data-i="${k}">
    <b>${esc(loc(x.t))}</b><span class="rmeta">${esc(x.y)} · ${t("textLang_"+x.lang)} · ${size}</span><span class="rfirst" lang="${x.lang}">${esc(first.length>70?first.slice(0,68)+"…":first)}</span></button>`;
}
const WISO=(lang,name,p)=>WIKISOURCE(lang,M[p.id]?.[lang]?.name||p.custom?.i18n?.[lang]?.name||catalogOf(p)?.[lang]||name);

/* ---------- «Бібліотека»: самые известные тексты ---------- */
let libLang="all";
function libraryView(){
  const rows=FAMOUS.map(([k,id])=>{const list=TEXTS[k]||[], i=list.findIndex(x=>x.id===id); return i<0?null:{k,i,x:list[i]}}).filter(Boolean);
  const langs=[...new Set(rows.map(r=>r.x.lang))];
  const shown=rows.filter(r=>libLang==="all"||r.x.lang===libLang);
  return `<section class="hero" style="grid-template-columns:minmax(0,1fr)"><div><span class="eyebrow">${t("libEyebrow")}</span><h1>${t("libA")} <em>${t("libB")}</em></h1></div></section>
    <div class="libbar chips" role="group">
      <button class="chip" data-action="lib-lang" data-l="all" aria-pressed="${libLang==="all"}">${t("libAll")}</button>
      ${langs.map(l=>`<button class="chip" data-action="lib-lang" data-l="${l}" aria-pressed="${libLang===l}">${t("langName_"+l)}</button>`).join("")}
    </div>
    <ol class="lib">${shown.map(({k,i,x})=>{const first=x.body.split("\n").find(l=>l.trim())||"";
      return `<li><span class="libn">${String(rows.indexOf(rows.find(r=>r.k===k&&r.i===i))+1).padStart(2,"0")}</span>
        <div class="libmain"><button class="libtitle" type="button" data-action="read-open" data-key="${esc(k)}" data-i="${i}">${esc(loc(x.t))}</button>
          <span class="rfirst" lang="${x.lang}">${esc(first)}</span>
          <span class="rmeta">${esc(authorName(k))} · ${esc(x.y)} · ${t("textLang_"+x.lang)}${x.translatedBy?" · "+esc(t("translatedBy",x.translatedBy)):""}</span></div>
        <button class="btn btn-line libauthor" type="button" data-action="person" data-name="${esc(authorName(k))}" data-disc="lit">${t("libAuthor")}</button></li>`}).join("")}</ol>
    <p class="gal-note" style="margin:8px 0 64px">${t("libNote")}</p>`;
}

/* ---------- читалка ---------- */
let RD=null; // {key,i}
let RDFS=(()=>{try{const v=+localStorage.getItem("folio-read-fs");if(v>=15&&v<=28)return v}catch{}return 19})();
function renderReader(){
  const el=document.getElementById("reader");
  if(!RD){el.hidden=true;el.innerHTML="";document.body.style.overflow=LB?"hidden":"";return}
  const list=TEXTS[RD.key], x=list[RD.i], who=authorName(RD.key);
  el.hidden=false; document.body.style.overflow="hidden";
  const body=x.prose?x.body.split(/\n\s*\n/).map(par=>`<p>${esc(par.trim())}</p>`).join("")
    :x.body.split(/\n\s*\n/).map(st=>`<p class="stanza">${st.split("\n").map(esc).join("<br>")}</p>`).join("");
  el.innerHTML=`<div class="rd-top">
      <span class="rd-who">${esc(who)} · ${RD.i+1} / ${list.length}</span>
      <div class="rd-tools"><button type="button" data-action="rd-font" data-d="-1" aria-label="${t("fontSmaller")}" title="${t("fontSmaller")}">A−</button><button type="button" data-action="rd-font" data-d="1" aria-label="${t("fontBigger")}" title="${t("fontBigger")}">A+</button><button type="button" data-action="rd-close" aria-label="${t("closeReader")}" title="${t("closeReader")}">×</button></div>
    </div>
    <article class="rd-page" style="--fs:${RDFS}px">
      <h2>${esc(loc(x.t))}</h2>
      <p class="rd-meta">${esc(x.y)} · ${t("textLang_"+x.lang)}${x.translatedBy?" · "+esc(t("translatedBy",x.translatedBy)):""}</p>
      ${x.note?`<p class="rd-note">${esc(loc(x.note))}</p>`:""}
      <div class="rd-body ${x.prose?"prose":"poem"}" lang="${x.lang}">${body}</div>
      <p class="rd-foot">${t("pdText")}</p>
    </article>
    <div class="rd-nav"><button type="button" class="btn btn-line" data-action="rd-step" data-d="-1" ${RD.i===0?"disabled":""}>${t("prevText")}</button><button type="button" class="btn btn-line" data-action="rd-step" data-d="1" ${RD.i>=list.length-1?"disabled":""}>${t("nextText")}</button></div>`;
  el.scrollTop=0;
}
function openReader(key,i){RD={key,i:+i};renderReader();document.querySelector("#reader [data-action=rd-close]")?.focus()}
function closeReader(){const k=RD&&RD.i;RD=null;renderReader();if(k!=null)document.querySelector(`.rcard[data-i="${k}"]`)?.focus({preventScroll:true})}
function stepReader(d){if(!RD)return;const n=TEXTS[RD.key].length;RD.i=Math.max(0,Math.min(n-1,RD.i+d));renderReader()}
function fontReader(d){RDFS=Math.max(15,Math.min(28,RDFS+d*2));try{localStorage.setItem("folio-read-fs",String(RDFS))}catch{};const a=document.querySelector("#reader .rd-page");if(a)a.style.setProperty("--fs",RDFS+"px")}

/* ---------- представители направлений: открыть страницу мастера ---------- */
function personInfo(name){
  const id=findLocal(name);
  if(id) return {id,built:true,owned:S.pages.some(p=>p.id===id),name:M[id][LANG].name,disc:M[id].disc,years:M[id].years};
  const own=S.pages.find(p=>p.custom&&[p.custom.seedName,...Object.values(p.custom.i18n||{}).map(x=>x?.name)].filter(Boolean).some(n=>norm(n)===norm(name)));
  if(own){const i=info(own);return {id:own.id,owned:true,name:i.name,disc:i.disc,years:i.years}}
  const c=findCatalog(name);
  if(c) return {cat:c,name:c[LANG],disc:c.d,genre:c.g};
  return {name};
}
function openPerson(name,disc){
  const pi=personInfo(name);
  if(pi.id&&(pi.built||pi.owned)){ if(pi.built) addPage(pi.id); else {current=pi.id;view="page";render()} return }
  if(pi.cat){addCustom(pi.cat[LANG],pi.cat.d,false,pi.cat.g);return}
  addCustom(name,["art","lit","music"].includes(disc)?disc:"art");
}
// карточка-превью при наведении на имя
function hidePersonCard(){const c=document.getElementById("pcard"); if(c) c.hidden=true}
document.addEventListener("pointerover",e=>{
  const b=e.target.closest?.(".chip.person"); if(!b||e.pointerType==="touch") return;
  const pi=personInfo(b.dataset.name), c=document.getElementById("pcard"); if(!c) return;
  const wq=!pi.id&&WORLD_Q?WORLD_Q.get(norm(pi.cat?.en||b.dataset.name))?.q:null, wsrc=wq&&mediaURL("p",wq);
  if(!pi.id&&!WORLD_Q) qByName(b.dataset.name);   // загрузить мировую базу для следующего наведения
  const ph=pi.id?photoOf(pi.id):wsrc?{src:wsrc}:null, status=pi.owned?t("pcOwned"):pi.built?t("pcBuilt"):pi.cat?t("pcCatalog"):t("pcNew");
  c.innerHTML=`<div class="pc-av">${ph?`<img src="${esc(ph.src)}" alt=""${ph.pos?` style="object-position:${ph.pos}"`:""}>`:`<span>${esc(initials(pi.name))}</span>`}</div>
    <div class="pc-tx"><b>${esc(pi.name)}</b><span>${pi.disc?t("disc_"+pi.disc):""}${pi.years?" · "+esc(pi.years):""}${pi.genre?" · "+esc(genreName(pi.genre)):""}</span><em>${status}</em><i>${t("pcOpen")}</i></div>`;
  c.hidden=false;
  const r=b.getBoundingClientRect(), w=c.offsetWidth, h=c.offsetHeight;
  let x=Math.min(innerWidth-w-12,Math.max(12,r.left+r.width/2-w/2)), y=r.top-h-10; if(y<12) y=r.bottom+10;
  c.style.left=x+"px"; c.style.top=y+"px";
});
document.addEventListener("pointerout",e=>{if(e.target.closest?.(".chip.person")&&!e.relatedTarget?.closest?.(".chip.person"))hidePersonCard()});
document.addEventListener("scroll",hidePersonCard,true);
