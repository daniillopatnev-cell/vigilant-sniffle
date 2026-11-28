/* =====================================================================
   ЧАТ С ИИ НА СТРАНИЦЕ МАСТЕРА (разговор хранится в p.chat)
   ===================================================================== */
const chatBusy=new Map(), chatErr={}; let chatConfirm=false;
const inl=x=>esc(x).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/^#{1,6}\s*/,"");
function mdLite(txt){
  const out=[]; let para=[], list=[];
  const flushP=()=>{if(para.length){out.push("<p>"+para.map(inl).join("<br>")+"</p>");para=[]}};
  const flushL=()=>{if(list.length){out.push("<ul>"+list.map(x=>"<li>"+inl(x)+"</li>").join("")+"</ul>");list=[]}};
  for(const line of String(txt||"").split("\n")){
    if(!line.trim()){flushP();flushL();continue}
    const m=line.match(/^\s*(?:[-•*]|\d+[.)])\s+(.*)$/);
    if(m){flushP();list.push(m[1])}else{flushL();para.push(line)}
  }
  flushP();flushL();
  return out.join("");
}
function msgHTML(m,k){
  if(m.r==="u") return `<div class="msg u"><span class="who">${t("you")}</span><div class="bubble">${esc(m.c).replace(/\n/g,"<br>")}</div></div>`;
  return `<div class="msg a"><span class="who">${t("aiName")}</span><div class="bubble">${mdLite(m.c)}</div>
    <div class="msg-tools"><button type="button" data-action="chat-note" data-k="${k}" ${m.noted?"disabled":""}>${m.noted?t("inNotes"):t("toNotes")}</button></div></div>`;
}
function chatHTML(p,i){
  if(!sample) return SERVER?.ai&&!ACCOUNT
    ? `<div class="chat"><p class="chat-intro">${t("chatSignIn")}</p><button class="btn" type="button" data-action="acct" style="align-self:flex-start">${t("signIn")}</button></div>`
    : `<div class="chat"><p class="chat-intro">${t("chatNoAI")}</p></div>`;
  const msgs=p.chat||[], busy=chatBusy.get(p.id), err=chatErr[p.id];
  return `<div class="chat" id="chatBox">
    <p class="chat-intro">${esc(t("chatIntro",i.name))}</p>
    ${msgs.length||busy||err?`<div class="msgs" id="msgs">${msgs.map(msgHTML).join("")}
      ${busy?`<div class="msg a"><span class="who">${t("aiName")}</span><div class="bubble" id="liveBubble">${busy.text?mdLite(busy.text):`<span class="typing"><i></i><i></i><i></i> ${t("chatThinking")}</span>`}</div></div>`:""}
      ${err?`<div class="msg a"><div class="bubble err">${esc(err)}</div></div>`:""}</div>`:""}
    ${!msgs.length&&!busy?`<div class="qs">${t("chatQs").map(q=>`<button type="button" data-action="chat-q">${esc(q)}</button>`).join("")}</div>`:""}
    <form class="ask" id="askForm"><textarea id="askInput" rows="1" aria-label="${esc(t("chatPh"))}" placeholder="${esc(t("chatPh"))}"></textarea><button class="btn btn-ink" type="submit" ${busy?"disabled":""}>${t("send")}</button></form>
    ${msgs.length?`<div class="chat-foot"><span>${msgs.filter(m=>m.r==="u").length} · ${t("chatTitle")}</span>${chatConfirm?`<span class="confirm">${t("clearAsk")} <button class="btn btn-line" type="button" data-action="chat-clear-yes">${t("yes")}</button><button class="btn btn-line" type="button" data-action="chat-clear-no">${t("cancel")}</button></span>`:`<button class="linkbtn" type="button" data-action="chat-clear">${t("clearChat")}</button>`}</div>`:""}
  </div>`;
}
function scrollMsgs(){const m=document.getElementById("msgs");if(m)m.scrollTop=m.scrollHeight}
function renderChat(id,focus){
  if(view!=="page"||current!==id) return;
  const box=document.getElementById("chatBox"); if(!box) return;
  const inp=document.getElementById("askInput"), val=inp?.value||"", had=document.activeElement===inp;
  const p=S.pages.find(x=>x.id===id); if(!p) return;
  box.outerHTML=chatHTML(p,info(p));
  const ni=document.getElementById("askInput"); if(ni){ni.value=val; if(had||focus) ni.focus({preventScroll:true})}
  scrollMsgs();
}
async function chatAsk(id,q){
  const p=S.pages.find(x=>x.id===id); q=String(q||"").trim();
  if(!p||!q||!sample||chatBusy.has(id)) return;
  p.chat=p.chat||[]; p.chat.push({r:"u",c:q,t:Date.now()});
  const today=new Date().toDateString(), last=[...S.history].reverse().find(h=>h.ev==="chat"&&h.id===id);
  if(!last||new Date(last.t).toDateString()!==today) log("chat",{id,name:info(p).name});
  save(); chatBusy.set(id,{text:""}); delete chatErr[id]; chatConfirm=false; renderChat(id,true);
  const i=info(p);
  const ctx=`Ты — дружелюбный ИИ-гид учебного сайта Folio. Человек изучает мастера «${i.name}» (${T.ru["disc_"+i.disc]}${i.years?", "+i.years:""}${i.country?", "+i.country:""}${i.movement?", направление: "+i.movement:""}).
На странице мастера уже есть биография: ${(i.bio||[]).join(" ")}
И работы: ${(i.works||[]).map(w=>{const [y,tt]=wk(w);return tt+" ("+y+")"}).join("; ")}.
Отвечай ${LN[LANG]}, понятно и интересно, как хороший учитель: 2–5 коротких абзацев или короткий список. Только достоверные факты; если не уверен, честно скажи об этом. Не пересказывай страницу без нужды. Из оформления можно только **жирный** и списки через «- ».`;
  const hist=p.chat.slice(-12).map(m=>({role:m.r==="u"?"user":"assistant",content:m.c}));
  while(hist.length&&hist[0].role!=="user") hist.shift();
  hist[0]={role:"user",content:ctx+"\n\nВопрос: "+hist[0].content};
  try{
    const r=await sample(hist,{modelTier:"default",cache:false,onText:({text})=>{
      const b=chatBusy.get(id); if(!b) return; b.text=text;
      const el=document.getElementById("liveBubble"); if(el&&view==="page"&&current===id){el.innerHTML=mdLite(text);scrollMsgs()}
    }});
    const q2=S.pages.find(x=>x.id===id);
    if(q2&&r?.text){q2.chat.push({r:"a",c:r.text,t:Date.now()}); q2.chat=q2.chat.slice(-60); save()}
  }catch(e){chatErr[id]=aiErr(e)}
  finally{chatBusy.delete(id); renderChat(id,true)}
}
function chatToNotes(k){
  const p=S.pages.find(x=>x.id===current); const m=p?.chat?.[k]; if(!m) return;
  const q=p.chat.slice(0,k).reverse().find(x=>x.r==="u");
  p.notes=(p.notes?p.notes.replace(/\s+$/,"")+"\n\n":"")+`— ${t("notesFrom")}${q?": "+q.c:""}\n${m.c.replace(/\*\*/g,"")}`;
  m.noted=true; save();
  const ta=document.getElementById("notes-"+p.id); if(ta) ta.value=p.notes;
  renderChat(p.id); toast(t("addedNotes"));
}
document.addEventListener("submit",e=>{
  if(e.target.id!=="askForm") return;
  e.preventDefault(); const inp=document.getElementById("askInput"); const q=inp.value; if(!q.trim()) return;
  inp.value=""; chatAsk(current,q);
});
document.addEventListener("keydown",e=>{
  if(e.target.id==="askInput"&&e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();e.target.form.requestSubmit()}
});
document.addEventListener("input",e=>{
  if(e.target.id==="askInput"){e.target.style.height="auto";e.target.style.height=Math.min(e.target.scrollHeight,160)+"px"}
});

