/* =====================================================================
   КОНСПЕКТ НА СТРАНИЦЕ МАСТЕРА — вместо копии статьи из Википедии.
   С сервером Folio конспект берётся из общей базы (/api/study), на claude.ai его пишет ИИ claude.ai.
   Пока конспекта нет — короткая справка из фактов и ссылка на полную биографию.
   ===================================================================== */
Object.assign(T.ru,{stLead:"Коротко",stLife:"Жизнь в нескольких датах",stLook_art:"Как узнать его картины",stLook_lit:"Перед тем как читать",stLook_music:"Как слушать",
  stRemember:"Запомни",stBusy:"Folio готовит конспект — несколько секунд…",stSrc:"Конспект Folio по материалам Википедии и Wikidata",stFull:"Полная биография в Википедии",
  stLimit:"Конспект для этого мастера ещё не готов: на сегодня лимит новых конспектов исчерпан. Загляни завтра — а пока почитай полную биографию.",stFail:"Конспект не получился.",stRetry:"Попробовать ещё раз"});
Object.assign(T.uk,{stLead:"Коротко",stLife:"Життя в кількох датах",stLook_art:"Як упізнати його картини",stLook_lit:"Перед тим як читати",stLook_music:"Як слухати",
  stRemember:"Запам’ятай",stBusy:"Folio готує конспект — кілька секунд…",stSrc:"Конспект Folio за матеріалами Вікіпедії та Wikidata",stFull:"Повна біографія у Вікіпедії",
  stLimit:"Конспект для цього майстра ще не готовий: на сьогодні ліміт нових конспектів вичерпано. Зазирни завтра — а поки почитай повну біографію.",stFail:"Конспект не вдався.",stRetry:"Спробувати ще раз"});
Object.assign(T.en,{stLead:"In short",stLife:"A life in a few dates",stLook_art:"How to recognise their paintings",stLook_lit:"Before you read",stLook_music:"How to listen",
  stRemember:"Remember",stBusy:"Folio is writing a study note — a few seconds…",stSrc:"Folio study note based on Wikipedia and Wikidata",stFull:"Full biography on Wikipedia",
  stLimit:"The study note for this master isn’t ready yet: today’s limit for new notes is used up. Come back tomorrow — meanwhile, read the full biography.",stFail:"The study note didn’t work out.",stRetry:"Try again"});

const studyBusy=new Set(), studyErr={};
const studyOf=p=>p.custom?.study?.[LANG]||null;

function studyHTML(s,disc){
  return `<div class="study">
    <p class="st-lead">${esc(s.lead)}</p>
    ${s.life?.length?`<h4 class="flabel">${t("stLife")}</h4><ol class="st-life">${s.life.map(x=>`<li><span class="y">${esc(x.y)}</span><span>${esc(x.t)}</span></li>`).join("")}</ol>`:""}
    ${s.look?`<div class="st-look"><h4 class="flabel">${t("stLook_"+(disc||"art"))}</h4><p>${esc(s.look)}</p></div>`:""}
    ${s.remember?.length?`<h4 class="flabel">${t("stRemember")}</h4><ul class="st-rem">${s.remember.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}
  </div>`;
}
// раздел «Биография»: у встроенных мастеров — свой текст; у собранных из Wikidata — конспект
function bioBody(p,i){
  if(!p.custom) return `<div class="bio">${i.bio.map(x=>`<p>${esc(x)}</p>`).join("")}</div>`;
  const key=p.id+":"+LANG, s=studyOf(p);
  const link=i.wiki?`<p class="gal-note st-src">${t("stSrc")} · <a href="${esc(i.wiki.url)}" target="_blank" rel="noopener">${t("stFull")} ↗</a></p>`:"";
  if(s) return studyHTML(s,i.disc)+link;
  const fb=`<p class="st-lead">${esc(studyFallback({name:i.name,years:i.years,country:i.country,movement:i.movement,disc:i.disc,lang:LANG}))}</p>`;
  if(studyBusy.has(key)) return `<div class="study">${fb}<p class="st-busy"><span class="dot"></span>${t("stBusy")}</p><div class="skel"></div><div class="skel" style="width:80%"></div><div class="skel" style="width:60%"></div></div>${link}`;
  const err=studyErr[key];
  if(err) return `<div class="study">${fb}<p class="gal-note">${t(err==="limit"?"stLimit":"stFail")}</p>${err==="limit"?"":`<button class="btn btn-line" type="button" data-action="study-retry" style="margin-top:10px">${t("stRetry")}</button>`}</div>${link}`;
  return `<div class="study">${fb}</div>${link}`;
}
async function loadStudy(id){
  const p=S.pages.find(x=>x.id===id), c=p?.custom, lang=LANG, key=id+":"+lang;
  if(!c||c.study?.[lang]||studyBusy.has(key)||studyErr[key]) return;
  const L=c.i18n?.[lang], q=c.wd?.q;
  if(!L?.bio) return;
  if(!(SERVER&&q)&&!sample) return;          // ни сервера, ни ИИ — остаётся справка и ссылка
  studyBusy.add(key); if(view==="page"&&current===id) render(true);
  try{
    let s=null;
    if(SERVER&&q){
      const r=await fetch(`/api/study?q=${encodeURIComponent(q)}&lang=${lang}`);
      const j=await r.json().catch(()=>({}));
      if(r.ok) s=j.data; else studyErr[key]=j.error==="limit"?"limit":"ai";
    }else{
      const i=info(p), src=L.bio.join("\n\n");
      const o=await sample.json(studyPrompt({name:i.name,years:i.years,country:i.country,movement:i.movement,disc:i.disc,lang,source:src,facts:L.facts,works:L.works}),{modelTier:"quick"});
      s=studyCheck(o,src,lang); if(!s) studyErr[key]="ai";
    }
    if(s){const cur=S.pages.find(x=>x.id===id); if(cur?.custom){cur.custom.study={...(cur.custom.study||{}),[lang]:s}; save()}}
  }catch{studyErr[key]="ai"}
  finally{studyBusy.delete(key); if(view==="page"&&current===id) render(true)}
}
