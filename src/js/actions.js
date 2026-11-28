/* =====================================================================
   ДЕЙСТВИЯ
   ===================================================================== */
function addPage(id,viaAI){
  if(S.pages.some(p=>p.id===id)){current=id;view="page";render();return}
  S.pages.push({id,addedAt:Date.now(),read:{bio:false,works:false,facts:false},board:[]});
  log(viaAI?"aiSuggest":"add",{id,name:M[id][LANG].name}); save(); if(TRACKS[id]) warmAll(id); current=id; view="page"; confirmRemove=false; render(); toast(t("tCreated"));
}
function findLocal(name){
  const q=norm(name); if(!q) return null;
  for(const [id,m] of Object.entries(M)) for(const l of Object.keys(LANGS)){const n=m[l].name;if(norm(n)===q||n.toLowerCase().split(/\s+/).some(w=>norm(w)===q))return id}
  return null;
}
function addCustom(name,disc,viaAI,genre,extra){
  name=name.trim();
  const local=findLocal(name); if(local){addPage(local,viaAI);return}
  const dup=S.pages.find(p=>p.custom&&Object.values(p.custom.i18n||{}).concat([{name:p.custom.seedName}]).some(x=>x?.name?.toLowerCase()===name.toLowerCase()));
  if(dup){current=dup.id;view="page";render();return}
  const id="custom-"+Date.now();
  S.pages.push({id,addedAt:Date.now(),read:{bio:false,works:false,facts:false},board:[],custom:{disc,seedName:name,years:"",palette:null,coverY:"",term:genre||"",i18n:{},...(extra||{})}});
  log(viaAI?"aiSuggest":"add",{id,name}); save();
  { const tk=trackKey(S.pages.find(x=>x.id===id)); if(tk) warmAll(tk); } // готовые фрагменты начинают готовиться сразу
  current=id; view="page"; confirmRemove=false; render();
}
function setLang(l){
  if(!LANGS[l]||l===LANG) return;
  LANG=l; try{localStorage.setItem("folio-lang",l)}catch{}
  if(aiSug&&aiSug!=="loading"&&aiSug.lang!==LANG) aiSug=null;
  render(true); renderDrawer(); warmLangs();
}

const THEME_KEY="folio-theme";
try{const th=localStorage.getItem(THEME_KEY);if(th==="dark"||th==="light")document.documentElement.dataset.theme=th}catch{}
function toggleTheme(){
  const root=document.documentElement;
  const dark=root.dataset.theme?root.dataset.theme==="dark":matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme=dark?"light":"dark";
  try{localStorage.setItem(THEME_KEY,root.dataset.theme)}catch{}
}

const modal=document.getElementById("modal"), mname=document.getElementById("mname"), msugg=document.getElementById("msugg");
let modalGenre=null;
/* направления, которые есть у мастеров выбранной области */
const modalGenres=d=>sortGenres([...Object.values(M).filter(m=>m.disc===d).map(m=>m.term),...CATALOG.filter(c=>c.d===d).map(c=>c.g)]);
function renderModalFilters(){
  document.getElementById("m-area").textContent=t("mArea");
  document.getElementById("m-genre").textContent=t("movement");
  document.getElementById("mdisc").innerHTML=["art","lit","music"].map(d=>`<button type="button" class="chip" data-d="${d}" aria-pressed="${d===modalDisc}">${t("disc_"+d)}</button>`).join("");
  document.getElementById("mgenre").innerHTML=[`<button type="button" class="chip sm" data-g="" aria-pressed="${!modalGenre}">${t("all")}</button>`,
    ...modalGenres(modalDisc).map(g=>`<button type="button" class="chip sm" data-g="${g}" aria-pressed="${g===modalGenre}">${esc(genreName(g))}</button>`)].join("");
}
/* нечёткий поиск: имя на любом из языков -> общий латинский «скелет» (транслитерация, похожие звуки слиты),
   сравнение с допуском на опечатки. «Хемінгуей» ~ «Хемінгвей», «Басё» ~ «Басьо», «Вивальди» ~ «Vivaldi» */
const TR={а:"a",б:"b",в:"v",г:"g",ґ:"g",д:"d",е:"e",є:"e",ё:"e",ж:"zh",з:"z",и:"i",і:"i",ї:"i",й:"i",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"h",ц:"ts",ч:"ch",ш:"sh",щ:"sh",ъ:"",ы:"i",ь:"",э:"e",ю:"iu",я:"ia","'":"","’":"","ʼ":""};
const SKEL=new Map();
function skel(s){
  const k=String(s||""); if(SKEL.has(k)) return SKEL.get(k);
  let x=k.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/./g,c=>TR[c]??c);
  x=x.replace(/kh/g,"h").replace(/ph/g,"f").replace(/x/g,"ks").replace(/q/g,"k").replace(/c(?=[eiy])/g,"s").replace(/c/g,"k")
     .replace(/[yj]/g,"i").replace(/[uw]/g,"v").replace(/[^a-z ]/g," ").replace(/(.)\1+/g,"$1").trim();
  const out=x.split(/\s+/).filter(Boolean); SKEL.set(k,out); return out;
}
function editDist(a,b,max){
  if(Math.abs(a.length-b.length)>max) return max+1;
  let prev=Array.from({length:b.length+1},(_,j)=>j);
  for(let i=1;i<=a.length;i++){const cur=[i];let best=i;
    for(let j=1;j<=b.length;j++){cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));best=Math.min(best,cur[j])}
    if(best>max) return max+1; prev=cur}
  return prev[b.length];
}
// насколько имя похоже на запрос: 0 — почти точно; Infinity — не похоже
function fuzzyScore(query,names){
  const qs=skel(query); if(!qs.length) return Infinity;
  const qq=qs.join(" "), max=qq.length<6?1:qq.length<10?2:3, first=new Set([qq[0],qq[1]]);   // короткий запрос — меньше «похожих», меньше шума
  let best=Infinity;
  for(const n of names){ const ws=skel(n);
    for(let i=0;i<ws.length;i++){ if(!first.has(ws[i][0])&&!first.has(ws[i][1])) continue;   // быстрый отсев: другое начало слова
      const w=ws.slice(i,i+qs.length).join(" ");
      best=Math.min(best,editDist(qq,w,max),editDist(qq,w.slice(0,qq.length),max)+0.5)}}
  return best<=max?best:Infinity;
}
function fillSugg(auto){
  const raw=mname.value.trim(), q=norm(raw);
  // если имя узнано — сразу выбрать его область
  if(auto&&q){
    const known=findLocal(raw), c=known?null:findCatalog(raw), d=known?M[known].disc:c?.d;
    if(d&&d!==modalDisc){modalDisc=d;modalGenre=null;renderModalFilters()}
  }
  const owned=new Set(S.pages.map(p=>p.id));
  const ownedNames=new Set(S.pages.map(p=>norm(info(p).name)));
  const hit=n=>!q||norm(n).includes(q);
  // без запроса — мастера выбранной области и направления; с запросом — поиск по всем
  const fits=(d,g)=>q?true:(d===modalDisc&&(!modalGenre||g===modalGenre));
  const built=Object.keys(M).filter(k=>!owned.has(k)&&fits(M[k].disc,M[k].term)&&Object.keys(LANGS).some(l=>hit(M[k][l].name)));
  const cat=CATALOG.map((c,i)=>({c,i})).filter(({c})=>fits(c.d,c.g)&&!ownedNames.has(norm(c[LANG]))&&[c.ru,c.uk,c.en].some(hit));
  if(auto&&q){const ds=new Set([...built.map(k=>M[k].disc),...cat.map(({c})=>c.d)]);
    if(ds.size===1){const d=[...ds][0];if(d!==modalDisc){modalDisc=d;modalGenre=null;renderModalFilters()}}}
  let wl=(q&&q.length>=2||modalGenre)&&WORLD?WORLD.map((w,i)=>({w,i})).filter(({w})=>fits(w.d,w.g)&&(!q||w.nn.some(n=>n.includes(q)))&&!ownedNames.has(w.nn[["ru","uk","en"].indexOf(LANG)])):[];
  // точных совпадений мало — добавляем похожие (опечатки, другое написание)
  if(q&&raw.length>=3&&built.length+cat.length+wl.length<4){
    const seenB=new Set(built), seenC=new Set(cat.map(x=>x.i)), seenW=new Set(wl.map(x=>x.i)), fz=[];
    for(const k of Object.keys(M)) if(!owned.has(k)&&!seenB.has(k)){const s=fuzzyScore(raw,Object.keys(LANGS).map(l=>M[k][l].name)); if(s<Infinity) fz.push({s,b:k})}
    CATALOG.forEach((c,i)=>{if(!seenC.has(i)&&!ownedNames.has(norm(c[LANG]))){const s=fuzzyScore(raw,[c.ru,c.uk,c.en]); if(s<Infinity) fz.push({s,c,i})}});
    (WORLD||[]).forEach((w,i)=>{if(!seenW.has(i)&&!ownedNames.has(norm(w[LANG]))){const s=fuzzyScore(raw,[w.ru,w.uk,w.en]); if(s<Infinity) fz.push({s,w,i})}});
    fz.sort((a,b)=>a.s-b.s).slice(0,8).forEach(x=>{if(x.b) built.push(x.b); else if(x.c) cat.push({c:x.c,i:x.i}); else wl.push({w:x.w,i:x.i})});
  }
  const rows=[...built.map(k=>`<button type="button" role="option" data-action="pick" data-id="${k}"><span class="nm">${esc(M[k][LANG].name)}<span class="tag">${esc(genreName(M[k].term))}</span></span><span>${t("disc_"+M[k].disc)} · ${esc(M[k].years)}</span></button>`),
    ...cat.map(({c,i})=>`<button type="button" role="option" data-action="pick-cat" data-i="${i}"><span class="nm">${esc(c[LANG])}<span class="tag">${esc(genreName(c.g))}</span></span><span>${t("disc_"+c.d)} · ${t("catWiki")}</span></button>`),
    ...wl.map(({w,i})=>`<button type="button" role="option" data-action="pick-world" data-i="${i}"><span class="nm">${esc(w[LANG])}${w.g?`<span class="tag">${esc(genreName(w.g))}</span>`:""}</span><span>${t("disc_"+w.d)}${w.y?" · "+esc(w.y):""}</span></button>`)].slice(0,q?14:40);
  msugg.innerHTML=rows.length?rows.join(""):(q?"":`<p class="mhint" style="padding:8px 12px">${t("mNoMore")}</p>`);
}
mname.addEventListener("input",()=>fillSugg(true));
document.getElementById("mdisc").addEventListener("click",e=>{const b=e.target.closest("[data-d]");if(!b)return;modalDisc=b.dataset.d;modalGenre=null;renderModalFilters();fillSugg(false)});
document.getElementById("mgenre").addEventListener("click",e=>{const b=e.target.closest("[data-g]");if(!b)return;modalGenre=b.dataset.g||null;renderModalFilters();fillSugg(false)});
document.getElementById("mform").addEventListener("submit",e=>{
  e.preventDefault();
  const name=mname.value.trim(); if(!name){mname.focus();return}
  modal.close();
  const c=findLocal(name)?null:findCatalog(name), w=c||findLocal(name)?null:findWorld(name);
  if(w) addCustom(w[LANG],w.d,false,w.g,{wd:{q:w.q,img:w.img},years:w.y});
  else addCustom(c?c[LANG]:name,c?c.d:modalDisc,false,c?.g);
});

document.addEventListener("click",async e=>{
  const b=e.target.closest("[data-action]"); if(!b) return;
  const a=b.dataset.action;
  if(a==="play"){playTrack(b.dataset.key,+b.dataset.k);return}
  if(a==="read-open"){openReader(b.dataset.key,b.dataset.i);return}
  if(a==="lib-lang"){libLang=b.dataset.l;render(true);return}
  if(a==="rd-close"){closeReader();return}
  if(a==="rd-step"){stepReader(+b.dataset.d);return}
  if(a==="rd-font"){fontReader(+b.dataset.d);return}
  if(a==="wiki-retry"){const p=S.pages.find(x=>x.id===current);if(p?.custom){delete p.custom.err?.[LANG];buildFromWiki(p.id,true)}return}
  if(a==="music-retry"){const p=S.pages.find(x=>x.id===current);if(p?.custom){delete p.custom.music;buildMusic(p.id)}return}
  if(a==="mp-toggle"){if(P)P.playing?pause():resume();return}
  if(a==="mp-prev"){stepTrack(-1);return}
  if(a==="mp-next"){stepTrack(1);return}
  if(a==="mp-close"){stopTrack();return}
  if(a==="mp-open"){current=b.dataset.id;view="page";confirmRemove=false;chatConfirm=false;render();setTimeout(()=>document.querySelector(".listen")?.scrollIntoView({behavior:"smooth",block:"center"}),50);return}
  if(a==="study-retry"){const k=current+":"+LANG; delete studyErr[k]; loadStudy(current); return}
  if(a==="note-color"||a==="note-del"||a==="note-go"||a==="notes-filter"){noteAction(a,b);return}
  if(a==="chat-q"){chatAsk(current,b.textContent);return}
  if(a==="chat-note"){chatToNotes(+b.dataset.k);return}
  if(a==="chat-clear"){chatConfirm=true;renderChat(current);return}
  if(a==="chat-clear-no"){chatConfirm=false;renderChat(current);return}
  if(a==="chat-clear-yes"){const p=S.pages.find(x=>x.id===current);if(p){p.chat=[];save()}chatConfirm=false;delete chatErr[current];renderChat(current);return}
  if(a==="lightbox"){lbOpen(b.closest("[data-gal]").dataset.gal,b.dataset.k);return}
  if(a==="lb-close"){lbClose();return}
  if(a==="lb-prev"){lbStep(-1);return}
  if(a==="lb-next"){lbStep(1);return}
  if(a==="lb-zoom"){if(lbSwiped)return;LB.zoom=!LB.zoom;renderLB();return}
  if(a==="gal-prev"){galGo(galIndex()-1);return}
  if(a==="gal-next"){galGo(galIndex()+1);return}
  if(a==="gal-go"){galGo(+b.dataset.k);return}
  if(a==="term"){e.preventDefault();openTerm(b.dataset.term,b.dataset.label,b.dataset.disc);return}
  if(a==="term-close"){closeTerm();return}
  if(a==="term-retry"){const k=termOpen.key+":"+LANG;delete termErr[k];renderDrawer();return}
  if(a==="person"){closeTerm();hidePersonCard();openPerson(b.dataset.name,b.dataset.disc);return}
  if(a==="theme"){toggleTheme()}
  else if(a==="lang"){setLang(b.dataset.lang)}
  else if(a==="nav"){view=b.dataset.view;confirmRemove=false;render()}
  else if(a==="filter"){filter=b.dataset.f;gfilter=null;render(true)}
  else if(a==="gfilter"){gfilter=b.dataset.g||null;render(true)}
  else if(a==="openpage"){current=b.dataset.id;view="page";confirmRemove=false;chatConfirm=false;render()}
  else if(a==="open"){mname.value="";modalGenre=null;renderModalFilters();fillSugg(false);modal.showModal();mname.focus();loadWorld()}
  else if(a==="close"){modal.close()}
  else if(a==="pick"){modal.close();addPage(b.dataset.id)}
  else if(a==="pick-cat"){const c=CATALOG[+b.dataset.i];modal.close();addCustom(c[LANG],c.d,false,c.g)}
  else if(a==="pick-world"){const w=WORLD[+b.dataset.i];modal.close();addCustom(w[LANG],w.d,false,w.g,{wd:{q:w.q,img:w.img},years:w.y})}
  else if(a==="ai-pick"){
    if(!sample){const s=suggestion();modal.close();if(s)addPage(s.id,true);else toast(t("tAllOwned"));return}
    b.disabled=true;b.textContent=t("mAIbusy");
    try{const s=await aiSuggest(modalDisc,modalGenre);modal.close();addCustom(s.name,s.disc,true,modalGenre&&s.disc===modalDisc?modalGenre:undefined);if(s.why)toast(s.why)}
    catch(err){toast(aiErr(err))}
    finally{b.disabled=false;b.textContent=t("mAI")}
  }
  else if(a==="adopt"){aiQueue=0;addPage(b.dataset.id,true)}
  else if(a==="next"){aiQueue++;render(true)}
  else if(a==="ask-ai"){askAI()}
  else if(a==="adopt-ai"){const s=aiSug;aiSug=null;addCustom(s.name,s.disc,true)}
  else if(a==="build"){buildPage(current,LANG)}
  else if(a==="more"){moreFacts(current)}
  else if(a==="read"){const p=S.pages.find(x=>x.id===current);const k=b.dataset.k;p.read[k]=!p.read[k];
    if(p.read[k]){const n=info(p).name;log("study",{id:p.id,name:n,k});if(pct(p)===100){log("full",{id:p.id,name:n});toast(t("tFull"))}}
    save();render(true)}
  else if(a==="remove"){confirmRemove=true;render(true)}
  else if(a==="remove-no"){confirmRemove=false;render(true)}
  else if(a==="remove-yes"){const p=S.pages.find(x=>x.id===current);const n=p?info(p).name:"";S.pages=S.pages.filter(x=>x.id!==current);if(p)log("removed",{name:n});confirmRemove=false;save();view="home";render();toast(t("tRemoved"))}
});
document.addEventListener("keydown",e=>{
  if((e.key==="Enter"||e.key===" ")&&e.target.matches?.('.logo[role="link"]')){e.preventDefault();e.target.click();return}
  if(RD){
    if(e.key==="Escape"){closeReader();e.preventDefault()}
    else if(e.key==="ArrowRight"&&!e.target.closest?.("input,textarea")){stepReader(1);e.preventDefault()}
    else if(e.key==="ArrowLeft"&&!e.target.closest?.("input,textarea")){stepReader(-1);e.preventDefault()}
    return;
  }
  if(LB){
    if(e.key==="Escape"){lbClose();e.preventDefault()}
    else if(e.key==="ArrowRight"){lbStep(1);e.preventDefault()}
    else if(e.key==="ArrowLeft"){lbStep(-1);e.preventDefault()}
    else if(e.key==="+"||e.key==="="||e.key==="z"){LB.zoom=!LB.zoom;renderLB()}
    return;
  }
  if(e.target?.id==="galTrack"&&(e.key==="ArrowRight"||e.key==="ArrowLeft")){e.preventDefault();galGo(galIndex()+(e.key==="ArrowRight"?1:-1));return}
  if(e.key==="Escape"&&termOpen){closeTerm();return}
  if((e.key==="Enter"||e.key===" ")&&e.target.matches?.('[role="button"][data-action]')){e.preventDefault();e.target.click()}
});

