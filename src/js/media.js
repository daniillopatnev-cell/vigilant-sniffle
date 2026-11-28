/* ---------- обложки ---------- */
function cover(p){
  const i=info(p), c=COVERS[p.id], who=esc(String(i.name).split(" ").slice(-1)[0]);
  if(p.custom && !hasContent(p)){
    const busy=[...generating].some(k=>k.startsWith(p.id+":"));
    return `<div class="cv cv-empty ${busy?"busy":""}" aria-hidden="true"><div class="frame">${esc(busy?t("aiBuildingShort"):t("draftCover"))}</div></div>`;
  }
  if(p.custom){
    const cu=p.custom, pal=cu.palette||DEFAULT_PAL, ct=i.coverT||i.name, y=cu.coverY||"";
    if(i.disc==="music") return `<div class="cv cv-music" role="img" aria-label="${esc(ct)}" style="--bg:${pal[2]};--sl:${pal[0]};--tx:${pal[2]};--lb:${pal[3]}">
      <div class="sleeve"><span class="st">${esc(ct)}</span><span class="sa">${who}</span></div><div class="vinyl"><span class="lbl"></span></div></div>`;
    if(i.disc==="lit") return `<div class="cv cv-lit" role="img" aria-label="${esc(ct)}" style="--bg:${pal[2]};--bk:${pal[0]};--tx:${pal[2]}">
      <div class="book"><span class="ba">${who}</span><span class="bt">${esc(ct)}</span></div></div>`;
    const cw=(cu.i18n?.[LANG]?.works||[]).find(w=>w.img&&w.t===i.coverT), cimg=cw&&(mediaURL("a",cu.wd?.q,cw.img)||(isClaude?null:commonsThumb(cw.img,500)));
    // картина целиком на размытом фоне из неё же: вертикальные картины не обрезаются в широкой шапке страницы
    if(cimg) return `<div class="cv cv-art cv-fit" style="--img:url('${esc(cimg)}')"><img src="${esc(cimg)}" alt="${esc(ct)} — ${esc(i.name)}" loading="lazy"><span class="cv-cap">${esc(ct)}${y?", "+esc(y):""}</span></div>`;
    return `<div class="cv cv-paint" role="img" aria-label="${esc(t("palette"))}" style="--p0:${pal[0]};--p1:${pal[1]};--p2:${pal[2]};--p3:${pal[3]};--p4:${pal[4]}"><span class="cv-cap">${esc(t("palette"))} · ${esc(ct)}${y?", "+esc(y):""}</span></div>`;
  }
  const ct=loc(c.t);
  if(i.disc==="music") return `<div class="cv cv-music" role="img" aria-label="${esc(ct)}" style="--bg:${c.bg};--sl:${c.sl};--tx:${c.tx};--lb:${c.lb}">
    <div class="sleeve"><span class="st">${esc(ct)}</span><span class="sa">${who}</span></div><div class="vinyl"><span class="lbl"></span></div></div>`;
  if(i.disc==="lit") return `<div class="cv cv-lit" role="img" aria-label="${esc(ct)}" style="--bg:${c.bg};--bk:${c.bk};--tx:${c.tx}">
    <div class="book"><span class="ba">${who}</span><span class="bt">${esc(ct)}</span></div></div>`;
  return `<div class="cv cv-art"><img src="${c.img}" alt="${esc(ct)} — ${esc(i.name)}" loading="lazy"><span class="cv-cap">${esc(ct)}, ${esc(loc(c.y))}</span></div>`;
}

/* ---------- портреты ---------- */
/* портрет мастера: встроенный → из каталога (файлы проекта) → найденный на Википедии (вне claude.ai) */
const catSlug=en=>String(en).normalize("NFKD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
function catalogOf(p){
  if(!p?.custom) return null;
  const names=[p.custom.seedName,...Object.values(p.custom.i18n||{}).map(x=>x?.name)].filter(Boolean).map(norm);
  return CATALOG.find(c=>[c.ru,c.uk,c.en].some(n=>names.includes(norm(n))))||null;
}
const fileLink=f=>COMMONS+"File:"+encodeURIComponent(String(f).replace(/ /g,"_"));

/* картины из открытой коллекции Art Institute of Chicago (CC0) — для художников, у которых в Wikidata мало изображений */
let MUSEUM={};
fetch("./data/museum.json").then(r=>r.ok?r.json():{}).then(j=>{MUSEUM=j||{}; if(view==="page") render(true)}).catch(()=>{});

/* ---------- картинки из пакетов media/p|a/<n>.wasm (создаёт tools/fetch_media.py) ----------
   Портреты всех мастеров и главные картины художников лежат по нескольку в одном файле: так они
   работают везде, и на claude.ai (там чужие картинки не показываются, а файлов можно не больше 511).
   Файл — модуль WebAssembly, но код не запускается: из раздела «folio» читаются оглавление и байты WebP. */
const MPACK=new Map(), MURL=new Map(); let mediaTimer=null;
function wasmSection(buf){
  const b=new Uint8Array(buf); let i=8;
  const leb=()=>{let n=0,s=0,x;do{x=b[i++];n+=(x&127)*2**s;s+=7}while(x&128);return n};
  if(b[0]!==0||b[1]!==0x61) return null;
  while(i<b.length){
    const id=b[i++], size=leb(), end=i+size;
    if(id===0){const nl=leb(), name=new TextDecoder().decode(b.subarray(i,i+nl)); i+=nl; if(name==="folio") return b.subarray(i,end)}
    i=end;
  }
  return null;
}
function loadPack(url){
  if(!MPACK.has(url)){
    const st={ready:false,index:{},data:null}; MPACK.set(url,st);
    fetch(url).then(r=>r.ok?r.arrayBuffer():null).then(buf=>{
      const sec=buf&&wasmSection(buf); if(!sec) return;
      const hl=new DataView(sec.buffer,sec.byteOffset,4).getUint32(0,true);
      st.index=JSON.parse(new TextDecoder().decode(sec.subarray(4,4+hl))); st.data=sec.subarray(4+hl);
    }).catch(()=>{}).finally(()=>{
      st.ready=true;
      // картинки пришли — перерисовать то, что на экране (одним разом, даже если пришло несколько пакетов)
      clearTimeout(mediaTimer); mediaTimer=setTimeout(()=>{render(true); if(LB) renderLB(); if(termOpen) renderDrawer()},40);
    });
  }
  return MPACK.get(url);
}
// undefined — пакет ещё загружается; null — такой картинки нет; иначе адрес картинки
function mediaURL(kind,q,file){
  if(!/^Q\d+$/.test(q||"")) return null;
  const key=kind==="p"?q:q+"|"+file;
  if(MURL.has(key)) return MURL.get(key);
  const st=loadPack(`./media/${kind}/${Number(q.slice(1))%(kind==="p"?64:128)}.wasm`);
  if(!st.ready) return undefined;
  const at=st.index[key];
  const url=at&&st.data?URL.createObjectURL(new Blob([st.data.subarray(at[0],at[0]+at[1])],{type:"image/webp"})):null;
  MURL.set(key,url); return url;
}
function photoOf(id){
  const pt=PORTRAITS[id];
  if(pt&&!MISSING.has(pt.src)){const cr=CREDITS[id+"-portrait"]; return {src:pt.src,pos:pt.pos,cap:loc(pt.cap),link:cr?COMMONS+encodeURI(cr.replace(/ /g,"_")):null}}
  const p=S.pages.find(x=>x.id===id); if(!p?.custom) return null;
  const c=catalogOf(p), sl=c&&catSlug(c.en), cp=sl&&CAT_PORTRAITS[sl];
  if(cp){const src="./img/people/cat/"+sl+".webp"; if(!MISSING.has(src)) return {src,cap:cp.author?t("photoBy",cp.author):"Wikimedia Commons",lic:cp.license,link:fileLink(cp.file)}}
  const q=p.custom.wd?.q;
  if(q){const src=mediaURL("p",q); if(src===undefined) return null; if(src) return {src,cap:"Wikimedia Commons",link:p.custom.wd.img?fileLink(p.custom.wd.img):null}}
  if(p.custom.wd?.img&&!isClaude){const src=commonsThumb(p.custom.wd.img); if(!MISSING.has(src)) return {src,cap:"Wikimedia Commons",link:fileLink(p.custom.wd.img)}}
  const ph=p.custom.photo;
  if(ph?.src&&!MISSING.has(ph.src)) return {src:ph.src,cap:ph.author?t("photoBy",ph.author):"Wikimedia Commons",lic:ph.license,link:ph.page};
  return null;
}
function avatar(id){const ph=photoOf(id);return ph?`<span class="avatar"><img src="${esc(ph.src)}" alt="" loading="lazy"${ph.pos?` style="object-position:${ph.pos}"`:""}></span>`:""}
function initials(n){const w=String(n||"").trim().split(/\s+/);return ((w[0]?.[0]||"")+(w.length>1?w[w.length-1][0]:"")).toUpperCase()}
function portraitFig(id,i){
  const ph=photoOf(id);
  if(!ph) return `<figure class="portrait"><div class="frame"><span class="mono">${esc(initials(i.name))}</span></div></figure>`;
  return `<figure class="portrait"><div class="frame"><img src="${esc(ph.src)}" alt="${esc(t("portrait"))}: ${esc(i.name)}"${ph.pos?` style="object-position:${ph.pos}"`:""}></div>
    <figcaption>${ph.link?`<a href="${esc(ph.link)}" target="_blank" rel="noopener">${esc(ph.cap)}</a>`:esc(ph.cap)}${ph.lic?` · ${esc(ph.lic)}`:""}</figcaption></figure>`;
}

/* Вне claude.ai сайт сам ищет фото на Википедии (на claude.ai песочница не пускает картинки с других сайтов —
   там работают только фото, скачанные в проект скриптом tools/fetch_images.py). */
const photoBusy=new Set(), photoTried=new Set(); // photoTried — уже искали в этот раз (без сети не повторяем до перезагрузки)
const plain=html=>{try{return (new DOMParser().parseFromString(String(html||""),"text/html").body.textContent||"").replace(/\s+/g," ").trim().slice(0,80)}catch{return ""}};
async function findPhoto(id){
  if(isClaude||!window.fetch) return;
  const p=S.pages.find(x=>x.id===id);
  if(!p?.custom||p.custom.photo!==undefined||p.custom.wd?.img||photoBusy.has(id)||photoTried.has(id)||photoOf(id)) return;
  photoBusy.add(id); photoTried.add(id);
  try{
    const c=catalogOf(p), tries=[], seen=new Set();
    const add=(l,n)=>{if(n&&!seen.has(l+n)){seen.add(l+n);tries.push([l,n])}};
    if(c) add("en",c.en);
    for(const l of [LANG,"en","uk","ru"]) add(l,p.custom.i18n?.[l]?.name||c?.[l]);
    add("uk",p.custom.seedName); add("ru",p.custom.seedName);
    let found=null, answered=false;
    for(const [l,n] of tries.slice(0,6)){
      const r=await fetch(`https://${l}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(n.replace(/ /g,"_"))}?redirect=true`).then(x=>{answered=true;return x.ok?x.json():null}).catch(()=>null);
      const src=r?.thumbnail?.source;
      if(r?.type==="standard"&&src&&src.includes("/wikipedia/commons/")){found={src,wiki:r.content_urls?.desktop?.page};break}
    }
    let photo=null;
    if(found){
      const parts=found.src.split("/"), file=decodeURIComponent(found.src.includes("/thumb/")?parts[parts.length-2]:parts[parts.length-1]);
      const j=await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=extmetadata&titles=File:${encodeURIComponent(file)}`).then(x=>x.json()).catch(()=>null);
      const md=j&&Object.values(j.query?.pages||{})[0]?.imageinfo?.[0]?.extmetadata, lic=md?.LicenseShortName?.value||"";
      if(/^(public domain|pd|cc0|cc by)/i.test(lic)) photo={src:found.src,license:lic,author:plain(md?.Artist?.value),page:fileLink(file)};
    }
    // нет сети — не запоминаем «фото нет», попробуем при следующем открытии
    const q=S.pages.find(x=>x.id===id); if(q&&(answered||photo)){q.custom.photo=photo; save()}
  }finally{photoBusy.delete(id); if(view==="page"&&current===id) render(true)}
}

/* ---------- галерея ---------- */
const canHover=matchMedia("(hover:hover)").matches;
const imgKey=src=>src.split("/").pop().replace(".webp","");
const MISSING=new Set();
const galItems=id=>(GALLERY[id]||customGallery(id)).filter(w=>!MISSING.has(w.img));
// у художников, собранных из Wikidata, — картины: своя копия из пакета, иначе с Commons (вне claude.ai)
function customGallery(id){
  const p=S.pages.find(x=>x.id===id), L=p?.custom?.i18n?.[LANG];
  if(!L||p.custom.disc!=="art"||L.src!=="wiki") return [];
  const q=p.custom.wd?.q;
  // своя копия из пакета (везде), иначе — с Commons (кроме claude.ai); для полного экрана вне claude.ai — крупная версия
  const g=(L.works||[]).filter(w=>w.img).map(w=>{const own=mediaURL("a",q,w.img);
    return {img:own||(isClaude?null:commonsThumb(w.img,960)),big:isClaude?null:commonsThumb(w.img,1280),t:w.t,to:w.to,y:w.y,n:w.n,file:w.img}}).filter(w=>w.img);
  for(const m of MUSEUM[q]||[]){
    const own=mediaURL("a",q,m.id), iiif=`https://www.artic.edu/iiif/2/${encodeURIComponent(m.img)}/full/843,/0/default.jpg`;
    if(own||!isClaude) g.push({img:own||iiif,big:isClaude?null:iiif,t:m.t,y:m.y,n:t("aicCredit"),link:m.link});
  }
  return g.length>=2?g:[];
}
let missTimer=null;
document.addEventListener("error",e=>{
  const im=e.target; if(im?.tagName!=="IMG") return;
  const src=im.getAttribute("src"); if(!src||MISSING.has(src)) return;
  MISSING.add(src);
  if(im.closest(".avatar,.av")){im.parentElement.remove();return}
  clearTimeout(missTimer); missTimer=setTimeout(()=>{render(true);if(LB)renderLB();if(termOpen)renderDrawer()},60);
},true);
function galleryHTML(id){
  const g=galItems(id);
  return `<div class="gal" data-gal="${id}">
    <div class="gal-bar"><span class="gal-count" id="galCount">${t("galCount",1,g.length)}</span>
      <div class="gal-nav"><button data-action="gal-prev" aria-label="${t("prev")}">‹</button><button data-action="gal-next" aria-label="${t("next")}">›</button></div></div>
    <div class="gal-track" id="galTrack" tabindex="0" aria-label="${t("gallery")}">
      ${g.map((w,k)=>`<figure class="slide" data-k="${k}">
        <button class="zoom" data-action="lightbox" data-k="${k}" aria-label="${esc(t("open"))}: ${esc(loc(w.t))}"><img src="${w.img}" alt="${esc(loc(w.t))}" loading="lazy" draggable="false"><span class="hint">${t(canHover?"zoomHint":"zoomTap")}</span></button>
        <figcaption><span class="y">${esc(loc(w.y))}</span><span class="t">${esc(loc(w.t))}</span>${w.to?`<span class="to">${esc(w.to)}</span>`:""}${w.pl?`<span class="pl">${esc(loc(w.pl))}</span>`:""}<span class="n">${esc(loc(w.n))}</span></figcaption></figure>`).join("")}
    </div>
    <div class="thumbs">${g.map((w,k)=>`<button data-action="gal-go" data-k="${k}" aria-current="${k===0}" aria-label="${esc(loc(w.t))}"><img src="${w.img}" alt="" loading="lazy"></button>`).join("")}</div>
    <p class="gal-note">${t(GALLERY[id]?"galNote":"galNoteWd")}</p></div>`;
}
function galIndex(){const tr=document.getElementById("galTrack");if(!tr)return 0;const sl=tr.querySelector(".slide");if(!sl)return 0;return Math.round(tr.scrollLeft/(sl.offsetWidth+14))}
function galGo(k){
  const tr=document.getElementById("galTrack"); if(!tr) return;
  const sl=tr.querySelectorAll(".slide"); k=Math.max(0,Math.min(sl.length-1,k));
  tr.scrollTo({left:sl[k].offsetLeft,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
}
function galSync(){
  const tr=document.getElementById("galTrack"); if(!tr) return;
  const n=tr.querySelectorAll(".slide").length, max=tr.scrollWidth-tr.clientWidth;
  const k=tr.scrollLeft>=max-4?n-1:galIndex();
  const c=document.getElementById("galCount"); if(c) c.textContent=t("galCount",k+1,n);
  document.querySelectorAll(".thumbs button").forEach((b,j)=>b.setAttribute("aria-current",String(j===k)));
}
document.addEventListener("scroll",e=>{if(e.target?.id==="galTrack")galSync()},true);
// точка приближения мягко догоняет курсор, а не прыгает за ним
const ZOOM=new Map(); let zoomRaf=null;
function zoomTick(){
  let moving=false;
  for(const [img,z] of ZOOM){
    if(!img.isConnected){ZOOM.delete(img);continue}
    z.x+=(z.tx-z.x)*0.14; z.y+=(z.ty-z.y)*0.14;
    img.style.setProperty("--zx",z.x.toFixed(2)+"%"); img.style.setProperty("--zy",z.y.toFixed(2)+"%");
    if(Math.abs(z.tx-z.x)>.05||Math.abs(z.ty-z.y)>.05) moving=true;
  }
  zoomRaf=moving?requestAnimationFrame(zoomTick):null;
}
document.addEventListener("pointermove",e=>{
  const box=e.target.closest?.(".zoom, .lb-stage"); if(!box) return;
  const img=box.querySelector("img"); if(!img) return;
  const r=img.getBoundingClientRect();
  const tx=Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100)), ty=Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100));
  let z=ZOOM.get(img);
  if(!z){z={x:tx,y:ty,tx,ty};ZOOM.set(img,z);img.style.setProperty("--zx",tx+"%");img.style.setProperty("--zy",ty+"%");return}
  z.tx=tx; z.ty=ty;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){z.x=tx;z.y=ty}
  if(!zoomRaf) zoomRaf=requestAnimationFrame(zoomTick);
});

/* ---------- лайтбокс ---------- */
let LB=null; // {id,k,zoom}
function renderLB(){
  const el=document.getElementById("lb");
  if(!LB){el.hidden=true;el.innerHTML="";document.body.style.overflow="";return}
  const g=galItems(LB.id), w=g[LB.k]; if(!w){LB=null;renderLB();return}
  const cr=w.file?null:CREDITS[imgKey(w.img)], lp=S.pages.find(x=>x.id===LB.id), who=lp?info(lp).name:(M[LB.id]?.[LANG]?.name||"");
  el.hidden=false; document.body.style.overflow="hidden";
  el.setAttribute("aria-label",loc(w.t));
  el.innerHTML=`<div class="lb-top"><span>${LB.k+1} / ${g.length}</span>
      <div class="tools"><button data-action="lb-zoom" aria-label="${t("lbZoom")}" aria-pressed="${LB.zoom}">${LB.zoom?"−":"+"}</button><button data-action="lb-close" aria-label="${t("lbClose")}">×</button></div></div>
    <div class="lb-stage ${LB.zoom?"zoomed":""}" id="lbStage">
      <button class="lb-arrow prev" data-action="lb-prev" aria-label="${t("prev")}">‹</button>
      <img src="${w.big||w.img}" alt="${esc(loc(w.t))}" draggable="false" data-action="lb-zoom"${w.big?` onerror="this.onerror=null;this.src='${w.img}'"`:""}>
      <button class="lb-arrow next" data-action="lb-next" aria-label="${t("next")}">›</button>
    </div>
    <div class="lb-cap"><span class="t">${esc(loc(w.t))}</span>
      <span class="m">${esc(who)}${w.y?" · "+esc(loc(w.y)):""}${w.pl?" · "+esc(loc(w.pl)):""}</span>
      <span class="m">${esc(loc(w.n))}</span>
      ${cr?`<span class="m">${t("source")}: <a href="${COMMONS+encodeURI(cr.replace(/ /g,"_"))}" target="_blank" rel="noopener">Wikimedia Commons</a> · ${t("pd")}</span>`:""}
      ${w.file?`<span class="m">${t("source")}: <a href="${esc(fileLink(w.file))}" target="_blank" rel="noopener">Wikimedia Commons</a></span>`:""}
      ${w.link?`<span class="m">${t("source")}: <a href="${esc(w.link)}" target="_blank" rel="noopener">Art Institute of Chicago</a> · CC0</span>`:""}</div>`;
}
function lbOpen(id,k){LB={id,k:+k,zoom:false};renderLB();document.querySelector("#lb [data-action=lb-close]")?.focus()}
function lbStep(d){if(!LB)return;const n=galItems(LB.id).length;LB.k=(LB.k+d+n)%n;LB.zoom=false;renderLB()}
function lbClose(){const k=LB?.k;LB=null;renderLB();if(k!=null){galGo(k);document.querySelector(`.zoom[data-k="${k}"]`)?.focus({preventScroll:true})}}
let swipeX=null;
document.addEventListener("pointerdown",e=>{if(e.target.closest?.("#lbStage")&&!LB?.zoom)swipeX=e.clientX});
document.addEventListener("pointerup",e=>{if(swipeX==null)return;const dx=e.clientX-swipeX;swipeX=null;if(Math.abs(dx)>60){lbStep(dx<0?1:-1);lbSwiped=true;setTimeout(()=>lbSwiped=false,50)}});
let lbSwiped=false;

/* ---------- подсказка из подборки ---------- */
function suggestion(){
  const owned=new Set(S.pages.map(p=>p.id));
  const free=Object.keys(M).filter(k=>!owned.has(k));
  if(!free.length) return null;
  const last=[...S.pages].reverse().find(p=>LINKS[p.id]);
  if(last && !owned.has(LINKS[last.id][0]) && aiQueue===0) return {id:LINKS[last.id][0],why:loc(LINKS[last.id][1])};
  const pick=free[aiQueue%free.length];
  const link=Object.values(LINKS).find(v=>v[0]===pick);
  return {id:pick,why:link?loc(link[1]):t("defaultWhy")};
}

