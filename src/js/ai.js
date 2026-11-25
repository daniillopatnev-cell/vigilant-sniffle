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
async function aiPage(name,disc,lang,qid){
  const r=await sample.json(`Составь учебную страницу о мастере (${T.ru["disc_"+disc]}): «${name}»${qid?` (Wikidata ${qid})`:""}.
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
  generating.add(key); if(p.custom.err) delete p.custom.err[lang];
  if(p.custom.disc==="music") buildMusic(id); // музыка подбирается одновременно со статьёй
  render(true);
  try{
    const c=p.custom, anyName=Object.values(c.i18n||{})[0]?.name||c.seedName;
    const r=await aiPage(anyName,c.disc,lang,c.wd?.q);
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
    // годы жизни стали известны: музыку композиторов, умерших после ${PD_LIMIT}, не играем
    const dy=deathYear(cu.years);
    if(cu.disc==="music"&&dy&&dy>=PD_LIMIT){
      if(P&&P.key==="c:"+id) stopTrack();
      delete cu.tracks; cu.music="copyright"; save();
    }else if(cu.disc==="music") buildMusic(id); // если область уточнилась только сейчас
    if(view!=="page"||current!==id) toast(t("tReady",r.name));
  }catch(e){
    const q=S.pages.find(x=>x.id===id); if(q){q.custom.err={...(q.custom.err||{}),[lang]:aiErr(e)};save()}
  }finally{generating.delete(key);render(true)}
}
/* ---------- ноты для композитора из коллекции ---------- */
const musicBusy=new Set();
const deathYear=y=>{const m=String(y||"").match(/(\d{4})\D*$/); return m?+m[1]:null};
const PD_LIMIT=1955; // музыка композиторов, умерших раньше, — в общественном достоянии
function sanitizeTracks(list){
  if(!Array.isArray(list)) return [];
  const out=[], tok=/^(_|[A-G][#b]?\d(\+[A-G][#b]?\d)*):\d*\.?\d+$/;
  for(const tr of list.slice(0,3)){
    if(!tr||!Array.isArray(tr.v)) continue;
    const bpm=Math.max(40,Math.min(220,+tr.bpm||90)), v=[];
    for(const x of tr.v.slice(0,4)){
      if(typeof x?.s!=="string") continue;
      const all=x.s.trim().split(/\s+/).filter(z=>z&&z!=="|"), ok=all.filter(z=>tok.test(z));
      if(!all.length||ok.length/all.length<.9) continue;
      const s=ok.join(" "), {notes,len}=parseSeq(s);
      if(!notes.length||notes.length>1500||len*60/bpm>95) continue;
      v.push({i:INSTR[x.i]?x.i:"piano",g:Math.max(.12,Math.min(.6,+x.g||.4)),s});
    }
    if(!v.length) continue;
    const tt=tr.t&&typeof tr.t==="object"?tr.t:{ru:tr.t,uk:tr.t,en:tr.t};
    const t3={ru:String(tt.ru||tt.uk||tt.en||""),uk:String(tt.uk||tt.ru||tt.en||""),en:String(tt.en||tt.ru||"")};
    if(!t3.ru) continue;
    out.push({t:t3,y:String(tr.y||""),inst:INSTR[tr.inst]?tr.inst:v[0].i,bpm,v,ai:true});
  }
  return out;
}
async function aiTracks(name){
  const r=await sample.json(`Ты помогаешь учебному сайту о музыке. Композитор: «${name}».
Нужны 2–3 узнаваемых фрагмента его самых известных произведений, чтобы их сыграл встроенный в сайт синтезатор.
Важно: только если музыка композитора в общественном достоянии (он умер до ${PD_LIMIT} года). Иначе верни {"tracks":[]}.
Нотная запись — строка токенов через пробел «Нота:длительность». Нота: буква A–G, при необходимости # или b, затем октава 1–7 (C4 — до первой октавы, A4 = 440 Гц). Длительность в долях: 1 — четверть, .5 — восьмая, .25 — шестнадцатая, 1.5, 2, 4. Пауза: «_:1». Аккорд: «C4+E4+G4:2». «|» — тактовая черта, необязательно.
Каждый фрагмент — 8–16 тактов самой известной темы, как можно точнее по оригиналу (тональность, ритм, мелодия). Лучше короче, но точно. Голоса: мелодия обязательно; по желанию бас или аккорды отдельными голосами той же общей длины.
Инструменты голосов: piano, organ, oboe, violin, strings, choir. g — громкость голоса от 0.2 до 0.5 (мелодия громче).
Верни ТОЛЬКО JSON:
{"tracks":[{"t":{"ru":"название по-русски","uk":"назва українською","en":"title in English"},"y":"год","inst":"основной инструмент","bpm":96,"v":[{"i":"violin","g":0.45,"s":"E5:1 D5:.5 C5:.5 | B4:2"},{"i":"strings","g":0.25,"s":"A3+C4+E4:2 | G3+B3+D4:2"}]}]}`,{modelTier:"default",cache:false});
  return sanitizeTracks(r?.tracks);
}
async function buildMusic(id){
  const p=S.pages.find(x=>x.id===id);
  if(!p?.custom||p.custom.disc!=="music"||!sample||musicBusy.has(id)) return;
  const tk=trackKey(p); if(tk){warmAll(tk);return}
  if(p.custom.music==="copyright"||p.custom.music==="none") return;
  const dy=deathYear(p.custom.years); if(dy&&dy>=PD_LIMIT){p.custom.music="copyright";save();render(true);return}
  musicBusy.add(id); if(view==="page"&&current===id) render(true);
  try{
    const name=Object.values(p.custom.i18n||{})[0]?.name||p.custom.seedName;
    const tracks=await aiTracks(name);
    const q=S.pages.find(x=>x.id===id); if(!q) return;
    const dy2=deathYear(q.custom.years);
    if(dy2&&dy2>=PD_LIMIT) q.custom.music="copyright";
    else if(tracks.length){q.custom.tracks=tracks; q.custom.music="done"; warmAll("c:"+id)}
    else q.custom.music="none";
    save();
  }catch{const q=S.pages.find(x=>x.id===id); if(q){q.custom.music="error"; save()}}
  finally{musicBusy.delete(id); render(true)}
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

