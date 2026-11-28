/* =====================================================================
   МИРОВАЯ БАЗА: тысячи мастеров из Wikidata (data/world.json, создаёт tools/fetch_world.py)
   и страницы из Википедии там, где нет ИИ (локально, GitHub Pages, Cloudflare).
   ===================================================================== */
Object.assign(T.ru,{worldMeta:"из Wikidata",wikiSrc:"Источник: Википедия, CC BY-SA 4.0",wikiMore:"Подробнее в Википедии ↗",wikiLangNote:l=>`Статья только на ${({en:"английском",uk:"украинском",ru:"русском"})[l]||l} языке.`,wikiBusy:"Собираю страницу из Википедии и Wikidata…",worksWiki:"Список произведений — в статье Википедии.",wikiNone:n=>`В Википедии и Wikidata не нашлось мастера «${n}». Проверь написание имени.`,wikiFail:"Не удалось загрузить данные из Википедии. Проверь интернет и попробуй ещё раз.",wikiLimit:"Сегодня с этого адреса собрано очень много новых страниц — попробуй завтра (уже собранные открываются как обычно).",wikiRetry:"Попробовать ещё раз",buildAI:"Написать с ИИ",srcData:"Источники: Wikidata (произведения, факты) и Википедия (биография)",catWiki:"Википедия + Wikidata",galNoteWd:"Изображения — Wikimedia Commons. Нажми на работу, чтобы открыть её на весь экран; лицензия указана на странице файла.",musicAI:"Подобрать фрагменты с ИИ",mHintWiki:"Можно вписать любое имя: биография, произведения и факты соберутся из Википедии и Wikidata.",bOffline2:"Коллекция хранится в этом браузере. Страницы собираются из Википедии и Wikidata."});
Object.assign(T.uk,{worldMeta:"з Wikidata",wikiSrc:"Джерело: Вікіпедія, CC BY-SA 4.0",wikiMore:"Докладніше у Вікіпедії ↗",wikiLangNote:l=>`Стаття лише ${({en:"англійською",uk:"українською",ru:"російською"})[l]||l} мовою.`,wikiBusy:"Збираю сторінку з Вікіпедії та Wikidata…",worksWiki:"Список творів — у статті Вікіпедії.",wikiNone:n=>`У Вікіпедії та Wikidata не знайшлося майстра «${n}». Перевір написання імені.`,wikiFail:"Не вдалося завантажити дані з Вікіпедії. Перевір інтернет і спробуй ще раз.",wikiLimit:"Сьогодні з цієї адреси зібрано дуже багато нових сторінок — спробуй завтра (уже зібрані відкриваються як зазвичай).",wikiRetry:"Спробувати ще раз",buildAI:"Написати з ШІ",srcData:"Джерела: Wikidata (твори, факти) і Вікіпедія (біографія)",catWiki:"Вікіпедія + Wikidata",galNoteWd:"Зображення — Wikimedia Commons. Натисни на роботу, щоб відкрити її на весь екран; ліцензію вказано на сторінці файлу.",musicAI:"Підібрати фрагменти з ШІ",mHintWiki:"Можна вписати будь-яке ім’я: біографія, твори й факти зберуться з Вікіпедії та Wikidata.",bOffline2:"Колекція зберігається в цьому браузері. Сторінки збираються з Вікіпедії та Wikidata."});
Object.assign(T.en,{worldMeta:"from Wikidata",wikiSrc:"Source: Wikipedia, CC BY-SA 4.0",wikiMore:"More on Wikipedia ↗",wikiLangNote:l=>`The article is only available in ${({en:"English",uk:"Ukrainian",ru:"Russian"})[l]||l}.`,wikiBusy:"Building the page from Wikipedia and Wikidata…",worksWiki:"The list of works is in the Wikipedia article.",wikiNone:n=>`Couldn’t find “${n}” on Wikipedia or Wikidata. Check the spelling.`,wikiFail:"Couldn’t load data from Wikipedia. Check your connection and try again.",wikiLimit:"Lots of new pages were built from this address today — try again tomorrow (pages already built open as usual).",wikiRetry:"Try again",buildAI:"Write with AI",srcData:"Sources: Wikidata (works, facts) and Wikipedia (biography)",catWiki:"Wikipedia + Wikidata",galNoteWd:"Images from Wikimedia Commons. Click a work to open it full screen; the licence is on the file page.",musicAI:"Pick excerpts with AI",mHintWiki:"Type any name: the biography, works and facts will be gathered from Wikipedia and Wikidata.",bOffline2:"Your collection is stored in this browser. Pages are built from Wikipedia and Wikidata."});

let WORLD=null, worldJob=null;
function loadWorld(){
  if(WORLD) return Promise.resolve(WORLD);
  if(worldJob) return worldJob;
  worldJob=fetch("./data/world.json").then(r=>r.ok?r.json():[]).catch(()=>[]).then(rows=>{
    // мастера стартовой подборки и каталога в мировой базе не повторяем, даже если имя записано иначе (Dostoyevsky/Dostoevsky)
    const key=n=>skel(n).join(" ");
    const known=new Set([...Object.keys(M).flatMap(k=>Object.keys(LANGS).map(l=>M[k][l].name)),...CATALOG.flatMap(c=>[c.ru,c.uk,c.en])].flatMap(n=>[norm(n),key(n)]));
    WORLD=rows.filter(r=>r&&r[2]).map(r=>({q:r[0],d:r[1],en:r[2],ru:humanOrder(r[3]||r[2]),uk:humanOrder(r[4]||r[3]||r[2]),y:r[5]||"",g:r[6]||"",img:r[7]||""}))
      .filter(w=>![w.en,w.ru,w.uk].some(n=>known.has(norm(n))||known.has(key(n))))
      .map(w=>({...w,nn:[w.ru,w.uk,w.en].map(norm)}));   // нормализованные имена — один раз, а не при каждой букве
    if(document.getElementById("modal")?.open) fillSugg(false);
    return WORLD;
  });
  return worldJob;
}
// «Чайковський Петро Ілліч» -> «Петро Чайковський» (подпись «фамилия имя отчество»)
function humanOrder(n){const w=String(n).split(/\s+/); return w.length===3&&/(вич|вна|ович|івна|ївна|іч|ич|ична)$/.test(w[2])?w[1]+" "+w[0]:n}
function findWorld(q){q=norm(q); if(!q||!WORLD) return null; return WORLD.find(w=>[w.ru,w.uk,w.en].some(n=>norm(n)===q))||null}
const commonsThumb=(file,w=500)=>`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${w}`;

/* страница из настоящих источников (Wikidata + Википедия) — основной способ везде, кроме claude.ai.
   С нашим сервером страница берётся из его базы (собрана один раз — дальше мгновенно у всех);
   без сервера (GitHub Pages, локально) браузер собирает её сам тем же кодом (src/lib/wikibuild.js). */
const wikiBusy=new Set(), wikiTried=new Set();
let WORLD_Q=null;   // любое имя из мировой базы (ru/uk/en) -> номер в Wikidata
async function qByName(...names){
  await loadWorld();
  if(!WORLD_Q){
    WORLD_Q=new Map();
    const rows=await fetch("./data/world.json").then(r=>r.ok?r.json():[]).catch(()=>[]);
    for(const r of rows) for(const n of [r[2],r[3],r[4]]) if(n&&!WORLD_Q.has(norm(n))) WORLD_Q.set(norm(n),{q:r[0],d:r[1],img:r[7]||""});
    // имена каталога, которых нет в мировой базе (создаёт tools/prebuild.mjs)
    const cq=await fetch("./data/catalog-q.json").then(r=>r.ok?r.json():{}).catch(()=>({}));
    for(const c of CATALOG) if(cq[c.en]) for(const n of [c.en,c.ru,c.uk]) if(!WORLD_Q.has(norm(n))) WORLD_Q.set(norm(n),{q:cq[c.en],d:c.d,img:""});
  }
  for(const n of names){const hit=n&&WORLD_Q.get(norm(n)); if(hit) return hit}
  return null;
}
// заранее собранные страницы (tools/prebuild.mjs): data/pages/<язык>/<номер % 64>.json — мгновенно и без внешних сайтов
const PACKS=new Map();
async function packPage(q,lang){
  if(!/^Q\d+$/.test(q||"")) return null;
  const url=`./data/pages/${lang}/${Number(q.slice(1))%64}.json`;
  if(!PACKS.has(url)) PACKS.set(url,fetch(url).then(r=>r.ok?r.json():{}).catch(()=>({})));
  return (await PACKS.get(url))[q]||null;
}
// при смене языка подписи карточек (имя, обложка) сразу берутся из готовых страниц на этом языке — тихо, без сети к Википедии
async function warmLangs(){
  const lang=LANG; let n=0;
  for(const p of S.pages){
    const c=p.custom, q=c?.wd?.q; if(!q||c.i18n?.[lang]) continue;
    const r=await packPage(q,lang); if(r&&LANG===lang&&!c.i18n?.[lang]){applyMaster(p,r,lang); n++; if(r.more&&!isClaude) setTimeout(()=>moreBio(p.id,q,c.disc,lang),400*n)}
  }
  if(n){save(); if(view==="home") render(true)}
}
async function fetchMaster({q,name,disc,lang}){
  if(SERVER){
    const qs=new URLSearchParams({lang}); if(q) qs.set("q",q); else qs.set("name",name); if(disc) qs.set("d",disc);
    const r=await fetch("/api/master?"+qs);
    if(r.status===404) return null;
    if(!r.ok){let j=null;try{j=await r.json()}catch{} throw {code:j?.error||"http"}}
    return (await r.json()).data;
  }
  if(!q){const hit=await wbResolve({name,lang}); if(!hit) return null; q=hit.q; disc=disc||hit.d}
  return wbBuild({q,lang,disc});
}
function applyMaster(p,r,lang){
  const c=p.custom;
  c.i18n=c.i18n||{};
  c.i18n[lang]={name:humanOrder(r.name),country:r.country,movement:r.movement,coverT:r.coverT,bio:r.bio,works:r.works,facts:r.facts,wiki:r.wiki,src:"wiki"};
  c.wd={...(c.wd||{}),q:r.q,img:c.wd?.img||r.image||""};
  if(r.disc) c.disc=r.disc;
  if(!c.years) c.years=r.years;
  if(!c.coverY) c.coverY=r.coverY;
  if(!c.palette) c.palette=DEFAULT_PAL;
  if(!c.term&&(r.movementEn||r.movement)) c.term=resolveTerm(r.movementEn,r.movement);
  if(c.err) delete c.err[lang];
  // музыка композиторов, умерших после ${PD_LIMIT}, ещё под авторским правом
  const dy=deathYear(c.years); if(c.disc==="music"&&dy&&dy>=PD_LIMIT) c.music="copyright";
}
async function moreBio(id,q,disc,lang){
  try{
    const r=await fetchMaster({q,disc,lang});
    const p=S.pages.find(x=>x.id===id), L=p?.custom?.i18n?.[lang];
    if(!r||!L||r.bio.join(" ").length<=L.bio.join(" ").length) return;
    L.bio=r.bio; L.wiki=r.wiki||L.wiki; save();
    if(view==="page"&&current===id&&LANG===lang) render(true);
  }catch{}
}
async function buildFromWiki(id,force){
  if(!window.fetch) return;
  const p=S.pages.find(x=>x.id===id), c=p?.custom, lang=LANG;
  if(!c||c.i18n?.[lang]?.bio||wikiBusy.has(id)||(!force&&wikiTried.has(id+":"+lang))) return;
  wikiBusy.add(id); wikiTried.add(id+":"+lang); if(view==="page"&&current===id) render(true);
  try{
    // номер в Wikidata: уже известен, есть в мировой базе или в каталоге — иначе ищем по имени
    let q=c.wd?.q, disc=c.disc;
    if(!q){const cat=catalogOf(p); const hit=await qByName(cat?.en,c.seedName,...Object.values(c.i18n||{}).map(x=>x?.name)); if(hit){q=hit.q; if(!c.wd?.img&&hit.img) c.wd={q,img:hit.img}}}
    // 1) готовая страница из заранее собранных; 2) на claude.ai внешние сайты закрыты — дальше пишет ИИ;
    // 3) иначе собираем из Wikidata и Википедии (с сервером — из его общей базы)
    let r=await packPage(q,lang);
    if(!r&&isClaude){if(sample&&!generating.has(id+":"+lang)&&!c.err?.[lang]) setTimeout(()=>buildPage(id,lang)); return}
    const fromPack=!!r;
    if(!r) r=await fetchMaster({q,name:c.seedName,disc,lang});
    const cur=S.pages.find(x=>x.id===id); if(!cur) return;
    // в готовой странице короткое вступление — показываем сразу, а полный текст догружаем в фоне
    if(fromPack&&r.more&&!isClaude) setTimeout(()=>moreBio(id,q||r.q,disc,lang),50);
    if(!r){cur.custom.err={...(cur.custom.err||{}),[lang]:t("wikiNone",c.seedName)}; save(); return}
    applyMaster(cur,r,lang); save();
    if(view!=="page"||current!==id) toast(t("tReady",r.name));
  }catch(e){
    const cur=S.pages.find(x=>x.id===id);
    if(cur){cur.custom.err={...(cur.custom.err||{}),[lang]:t(e?.code==="limit_build"?"wikiLimit":"wikiFail")}; save()}
  }finally{wikiBusy.delete(id); if(view==="page"&&current===id) render(true)}
}
