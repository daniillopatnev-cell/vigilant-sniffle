/* =====================================================================
   ИИ
   ===================================================================== */
function aiErr(e){
  if(e?.code==="not_granted") return t("tNotGranted");
  if(e?.code==="rate_limited") return t("tBusy");
  return e?.userMessage||t("tFail");
}
async function aiSuggest(disc,genre){
  const owned=S.pages.map(p=>info(p).name);
  const scope=(disc?`Область: ${T.ru["disc_"+disc]}.`:"Область любая: живопись, литература или музыка — выбери ту, что разнообразит коллекцию.")+(genre?` Направление: ${TERMS[genre]?.ru?.name||GENRES[genre]?.ru||genre}.`:"");
  const r=await sample.json(`Ты ИИ-ассистент учебного сайта, где человек по одному изучает великих мастеров.
${scope}
Уже в коллекции: ${owned.length?owned.join(", "):"пока никого"}.
Посоветуй ОДНОГО нового мастера, которого нет в коллекции. Чередуй страны, эпохи и стили; иногда предлагай не самого очевидного, но значимого. Если в коллекции кто-то есть, по возможности свяжи совет с ним.
Пиши ${LN[LANG]}.
Верни ТОЛЬКО JSON: {"name":"имя и фамилия","disc":"art|lit|music","why":"1–2 предложения, почему именно он и как связан с уже изученными"}`,{modelTier:"quick",cache:false});
  if(!r||!r.name) throw {userMessage:t("tNoPick")};
  return {name:String(r.name),disc:["art","lit","music"].includes(r.disc)?r.disc:(disc||"art"),why:String(r.why||""),lang:LANG};
}
async function aiPage(name,disc,lang){
  const r=await sample.json(`Составь учебную страницу о мастере (${T.ru["disc_"+disc]}): «${name}».
Пиши ${LN[lang]}, простым живым языком, только достоверные факты, без выдумок. Если имя неоднозначно, выбери самого известного мастера с таким именем в этой области. Если такого мастера нет вовсе, верни {"error":"коротко почему"}.
Верни ТОЛЬКО JSON:
{"name":"полное имя","disc":"art|lit|music","country":"страна","years":"годы жизни, например 1840–1926","movement":"направление или стиль","movement_en":"то же направление по-английски",
"palette":["5 цветов #RRGGBB, характерных для его творчества: [0] тёмный, [1] средний, [2] светлый, [3] яркий акцент, [4] глубокий тёмный"],
"cover":{"t":"название самой известной работы","y":"год"},
"bio":["3 абзаца биографии по 2–3 предложения"],
"works":[{"y":"год","t":"название","n":"одно предложение, чем знаменита"}],
"facts":["3 необычных, запоминающихся факта"]}
В works дай 4–6 главных работ по хронологии.`,{modelTier:"default"});
  if(!r||r.error||!r.name) throw {userMessage:r?.error?t("tNotFound",r.error):t("tIncomplete")};
  const hex=c=>/^#[0-9a-f]{6}$/i.test(c);
  return {name:String(r.name),disc:["art","lit","music"].includes(r.disc)?r.disc:disc,country:String(r.country||""),years:String(r.years||""),
    movement:String(r.movement||""),movement_en:String(r.movement_en||""),
    palette:Array.isArray(r.palette)&&r.palette.length===5&&r.palette.every(hex)?r.palette:null,
    coverT:String(r.cover?.t||""),coverY:String(r.cover?.y||""),
    bio:(r.bio||[]).map(String).slice(0,5),
    works:(r.works||[]).slice(0,8).map(w=>({y:String(w.y||""),t:String(w.t||""),n:String(w.n||"")})),
    facts:(r.facts||[]).map(String).slice(0,5)};
}
async function buildPage(id,lang=LANG){
  const p=S.pages.find(x=>x.id===id); if(!p||!p.custom) return;
  const key=id+":"+lang; if(generating.has(key)) return;
  if(!sample){toast(t("tAIoff"));return}
  generating.add(key); if(p.custom.err) delete p.custom.err[lang]; render(true);
  try{
    const c=p.custom, anyName=Object.values(c.i18n||{})[0]?.name||c.seedName;
    const r=await aiPage(anyName,c.disc,lang);
    const q=S.pages.find(x=>x.id===id); if(!q) return;
    const cu=q.custom;
    cu.i18n=cu.i18n||{};
    cu.i18n[lang]={name:r.name,country:r.country,movement:r.movement,coverT:r.coverT,bio:r.bio,works:r.works,facts:r.facts};
    if(!cu.palette) cu.palette=r.palette||DEFAULT_PAL;
    if(!cu.years) cu.years=r.years;
    if(!cu.coverY) cu.coverY=r.coverY;
    if(!cu.term) cu.term=resolveTerm(r.movement_en,r.movement);
    if(cu.disc!==r.disc) cu.disc=r.disc;
    log("aiBuilt",{id,name:r.name}); save();
    if(view!=="page"||current!==id) toast(t("tReady",r.name));
  }catch(e){
    const q=S.pages.find(x=>x.id===id); if(q){q.custom.err={...(q.custom.err||{}),[lang]:aiErr(e)};save()}
  }finally{generating.delete(key);render(true)}
}
async function moreFacts(id){
  const p=S.pages.find(x=>x.id===id); const i=info(p);
  moreBusy.add(id); render(true);
  try{
    const known=[...(i.facts||[]),...(p.extra?.[LANG]||[])];
    const r=await sample.json(`Вот факты, которые человек уже знает о мастере «${i.name}»: ${JSON.stringify(known)}.
Дай 3 НОВЫХ интересных и достоверных факта, не повторяя эти. Пиши ${LN[LANG]}, по 1–2 предложения. Верни ТОЛЬКО JSON-массив строк.`,{modelTier:"default",cache:false});
    const add=Array.isArray(r)?r.map(String).filter(Boolean).slice(0,3):[];
    if(add.length){p.extra={...(p.extra||{}),[LANG]:[...(p.extra?.[LANG]||[]),...add]};log("more",{id,name:i.name,k:add.length});save()}
  }catch(e){toast(aiErr(e))}
  finally{moreBusy.delete(id);render(true)}
}
async function askAI(){
  if(!sample){toast(t("tAIoff"));return}
  aiSug="loading"; render(true);
  try{aiSug=await aiSuggest(null)}catch(e){aiSug=null;toast(aiErr(e))}
  render(true);
}
async function buildTerm(key,label,disc){
  const k=key+":"+LANG; if(termBusy.has(k)) return;
  termBusy.add(k); delete termErr[k]; renderDrawer();
  try{
    const r=await sample.json(`Объясни направление (течение, стиль) «${label}» в области: ${T.ru["disc_"+disc]||"искусство"}.
Пиши ${LN[LANG]}, просто и точно, для того, кто только начинает изучать искусство. Только достоверные сведения.
Верни ТОЛЬКО JSON: {"name":"название направления","period":"годы или век","def":"2–3 предложения: что это такое","origin":"2–3 предложения: где, когда и почему возникло, откуда название","traits":["3 главные черты"],"recognize":["4 признака, по которым его можно узнать в произведении"],"works":["3 ключевые работы в формате «Название — Автор, год»"],"before":"одно предложение: что было до него","after":"одно предложение: что пришло после или на что повлияло","fact":"один интересный достоверный факт","people":["3–4 главных представителя"]}`,{modelTier:"default"});
    if(!r||!r.name||!r.def) throw {userMessage:t("tIncomplete")};
    const arr=(x,n)=>(Array.isArray(x)?x:[]).map(String).slice(0,n);
    S.terms[key]={...(S.terms[key]||{}),[LANG]:{name:String(r.name),period:String(r.period||""),def:String(r.def),origin:String(r.origin||""),traits:arr(r.traits,5),recognize:arr(r.recognize,5),works:arr(r.works,4),before:String(r.before||""),after:String(r.after||""),fact:String(r.fact||""),people:arr(r.people,6)}};
    save();
  }catch(e){termErr[k]=aiErr(e)}
  finally{termBusy.delete(k);renderDrawer();render(true)}
}

