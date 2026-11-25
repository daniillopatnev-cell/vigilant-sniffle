/* =====================================================================
   МИРОВАЯ БАЗА: тысячи мастеров из Wikidata (data/world.json, создаёт tools/fetch_world.py)
   и страницы из Википедии там, где нет ИИ (локально, GitHub Pages, Cloudflare).
   ===================================================================== */
Object.assign(T.ru,{worldMeta:"из Wikidata",wikiSrc:"Источник: Википедия, CC BY-SA 4.0",wikiMore:"Подробнее в Википедии ↗",wikiLangNote:l=>`Статья только на ${({en:"английском",uk:"украинском",ru:"русском"})[l]||l} языке.`,wikiBusy:"Загружаю статью из Википедии…",worksWiki:"Список произведений соберёт ИИ-ассистент на claude.ai. А пока — статья в Википедии."});
Object.assign(T.uk,{worldMeta:"з Wikidata",wikiSrc:"Джерело: Вікіпедія, CC BY-SA 4.0",wikiMore:"Докладніше у Вікіпедії ↗",wikiLangNote:l=>`Стаття лише ${({en:"англійською",uk:"українською",ru:"російською"})[l]||l} мовою.`,wikiBusy:"Завантажую статтю з Вікіпедії…",worksWiki:"Список творів збере ШІ-асистент на claude.ai. А поки — стаття у Вікіпедії."});
Object.assign(T.en,{worldMeta:"from Wikidata",wikiSrc:"Source: Wikipedia, CC BY-SA 4.0",wikiMore:"More on Wikipedia ↗",wikiLangNote:l=>`The article is only available in ${({en:"English",uk:"Ukrainian",ru:"Russian"})[l]||l}.`,wikiBusy:"Loading the Wikipedia article…",worksWiki:"The AI assistant on claude.ai will compile the list of works. Meanwhile, here is the Wikipedia article."});

let WORLD=null, worldJob=null;
function loadWorld(){
  if(WORLD) return Promise.resolve(WORLD);
  if(worldJob) return worldJob;
  worldJob=fetch("./data/world.json").then(r=>r.ok?r.json():[]).catch(()=>[]).then(rows=>{
    const known=new Set([...Object.keys(M).map(k=>norm(M[k].en.name)),...CATALOG.map(c=>norm(c.en))]);
    WORLD=rows.filter(r=>r&&r[2]&&!known.has(norm(r[2]))).map(r=>({q:r[0],d:r[1],en:r[2],ru:r[3]||r[2],uk:r[4]||r[3]||r[2],y:r[5]||"",g:r[6]||"",img:r[7]||""}));
    if(document.getElementById("modal")?.open) fillSugg(false);
    return WORLD;
  });
  return worldJob;
}
function findWorld(q){q=norm(q); if(!q||!WORLD) return null; return WORLD.find(w=>[w.ru,w.uk,w.en].some(n=>norm(n)===q))||null}
const commonsThumb=(file,w=420)=>`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${w}`;

/* страница из Википедии — когда нет ИИ */
const wikiBusy=new Set(), wikiTried=new Set();
async function buildFromWiki(id){
  if(sample||!window.fetch) return;
  const p=S.pages.find(x=>x.id===id), c=p?.custom;
  if(!c||c.i18n?.[LANG]?.bio||wikiBusy.has(id)||wikiTried.has(id+":"+LANG)) return;
  wikiBusy.add(id); wikiTried.add(id+":"+LANG); if(view==="page"&&current===id) render(true);
  try{
    // точное название статьи на нужном языке — через Wikidata, иначе по имени
    let links={};
    if(c.wd?.q){
      const j=await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${c.wd.q}&props=sitelinks&sitefilter=${LANG}wiki|enwiki|ukwiki|ruwiki&format=json&origin=*`).then(r=>r.json()).catch(()=>null);
      for(const [k,v] of Object.entries(j?.entities?.[c.wd.q]?.sitelinks||{})) links[k.replace("wiki","")]=v.title;
    }
    // если Wikidata не ответила — ищем статью просто по имени (на своём языке и на английском)
    const w=c.wd?.q&&WORLD?.find(x=>x.q===c.wd.q);
    const tries=[[LANG,links[LANG]||w?.[LANG]||c.seedName],["en",links.en||w?.en],["uk",links.uk],["ru",links.ru]].filter(x=>x[1]);
    let found=null;
    for(const [l,title] of tries){
      const r=await fetch(`https://${l}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(String(title).replace(/ /g,"_"))}?redirect=true`).then(x=>x.ok?x.json():null).catch(()=>null);
      if(r?.type==="standard"&&r.extract){found={l,r};break}
    }
    if(found){
      const {l,r}=found, paras=String(r.extract).split(/\n+/).filter(Boolean);
      c.i18n=c.i18n||{};
      c.i18n[LANG]={name:l===LANG?(r.titles?.normalized||r.title):(c.i18n?.[LANG]?.name||(c.wd&&WORLD?.find(w=>w.q===c.wd.q)?.[LANG])||r.title),
        country:"",movement:"",coverT:"",bio:paras,works:[],facts:[],wiki:{url:r.content_urls?.desktop?.page||"",lang:l}};
      if(!c.photo&&!c.wd?.img&&r.thumbnail?.source?.includes("/wikipedia/commons/")) c.photo={src:r.thumbnail.source,license:"",author:"",page:r.content_urls?.desktop?.page||""};
      save();
    }
  }finally{wikiBusy.delete(id); if(view==="page"&&current===id) render(true)}
}
