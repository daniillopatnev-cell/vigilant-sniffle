/* =====================================================================
   СВОЙ СЕРВЕР (Cloudflare): аккаунт, облачное сохранение и ИИ через /api
   Если сайт открыт не с нашего сервера (claude.ai, GitHub Pages, файл), этот модуль молчит.
   ===================================================================== */
Object.assign(T.ru,{chatSignIn:"Войди в аккаунт (это бесплатно) — и спрашивай ИИ о мастере что угодно: о жизни, работах, эпохе.",signIn:"Войти",acctTitleIn:"Вход в Folio",acctTitleUp:"Новый аккаунт",acctEye:"Аккаунт",acctEmail:"Почта",acctPass:"Пароль",acctPassHint:"не меньше 8 символов",
  acctInvite:"Код приглашения",acctDoIn:"Войти",acctDoUp:"Создать аккаунт",acctToUp:"Нет аккаунта? Зарегистрироваться",acctToIn:"Уже есть аккаунт? Войти",
  acctOut:"Выйти",acctAs:"Ты вошёл как",acctNote:"Коллекция, нотатки и чаты с ИИ хранятся в аккаунте и открываются с любого устройства.",acctBusy:"Минутку…",
  e_exists:"Эта почта уже зарегистрирована — попробуй войти.",e_bad:"Неверная почта или пароль.",e_invite:"Неверный код приглашения.",e_email:"Проверь адрес почты.",
  e_short:"Пароль должен быть не короче 8 символов.",e_many:"Слишком много попыток. Подожди 15 минут.",e_net:"Сервер не отвечает. Проверь интернет и попробуй ещё раз.",
  bSignIn:"Войди или создай аккаунт (кнопка «Войти» вверху), чтобы включить ИИ и хранить коллекцию в облаке.",
  bSignInNoAI:"Войди или создай аккаунт (кнопка «Войти» вверху), чтобы коллекция, заметки и прогресс хранились в облаке и открывались с любого устройства.",
  tLimit:"На сегодня лимит запросов к ИИ исчерпан — продолжим завтра.",tLogin:"Войди в аккаунт, чтобы пользоваться ИИ.",tSynced:"Коллекция обновлена: были изменения на другом устройстве.",
  tSignedIn:"Готово! Коллекция теперь хранится в аккаунте."});
Object.assign(T.uk,{chatSignIn:"Увійди в акаунт (це безкоштовно) — і питай ШІ про майстра що завгодно: про життя, роботи, епоху.",signIn:"Увійти",acctTitleIn:"Вхід у Folio",acctTitleUp:"Новий акаунт",acctEye:"Акаунт",acctEmail:"Пошта",acctPass:"Пароль",acctPassHint:"не менше 8 символів",
  acctInvite:"Код запрошення",acctDoIn:"Увійти",acctDoUp:"Створити акаунт",acctToUp:"Немає акаунта? Зареєструватися",acctToIn:"Вже є акаунт? Увійти",
  acctOut:"Вийти",acctAs:"Ти ввійшов як",acctNote:"Колекція, нотатки й чати з ШІ зберігаються в акаунті та відкриваються з будь-якого пристрою.",acctBusy:"Хвилинку…",
  e_exists:"Ця пошта вже зареєстрована — спробуй увійти.",e_bad:"Неправильна пошта або пароль.",e_invite:"Неправильний код запрошення.",e_email:"Перевір адресу пошти.",
  e_short:"Пароль має бути не коротшим за 8 символів.",e_many:"Забагато спроб. Зачекай 15 хвилин.",e_net:"Сервер не відповідає. Перевір інтернет і спробуй ще раз.",
  bSignIn:"Увійди або створи акаунт (кнопка «Увійти» вгорі), щоб увімкнути ШІ й зберігати колекцію в хмарі.",
  bSignInNoAI:"Увійди або створи акаунт (кнопка «Увійти» вгорі), щоб колекція, нотатки й прогрес зберігалися в хмарі та відкривалися з будь-якого пристрою.",
  tLimit:"На сьогодні ліміт запитів до ШІ вичерпано — продовжимо завтра.",tLogin:"Увійди в акаунт, щоб користуватися ШІ.",tSynced:"Колекцію оновлено: були зміни на іншому пристрої.",
  tSignedIn:"Готово! Колекція тепер зберігається в акаунті."});
Object.assign(T.en,{chatSignIn:"Sign in (it’s free) and ask the AI anything about this master: life, works, era.",signIn:"Sign in",acctTitleIn:"Sign in to Folio",acctTitleUp:"New account",acctEye:"Account",acctEmail:"Email",acctPass:"Password",acctPassHint:"at least 8 characters",
  acctInvite:"Invite code",acctDoIn:"Sign in",acctDoUp:"Create account",acctToUp:"No account yet? Sign up",acctToIn:"Already have an account? Sign in",
  acctOut:"Sign out",acctAs:"Signed in as",acctNote:"Your collection, notes and AI chats are stored in your account and open on any device.",acctBusy:"One moment…",
  e_exists:"This email is already registered — try signing in.",e_bad:"Wrong email or password.",e_invite:"Wrong invite code.",e_email:"Check the email address.",
  e_short:"The password must be at least 8 characters.",e_many:"Too many attempts. Wait 15 minutes.",e_net:"The server isn’t responding. Check your connection and try again.",
  bSignIn:"Sign in or create an account (the “Sign in” button at the top) to turn on AI and keep your collection in the cloud.",
  bSignInNoAI:"Sign in or create an account (the “Sign in” button at the top) to keep your collection, notes and progress in the cloud on any device.",
  tLimit:"Today’s AI request limit is used up — let’s continue tomorrow.",tLogin:"Sign in to use AI.",tSynced:"Collection updated: there were changes on another device.",
  tSignedIn:"Done! Your collection is now stored in your account."});

let SERVER=null;        // {invite,ai} — сайт открыт с нашего сервера
let ACCOUNT=null;       // {email} — вошёл
let serverVer=0;        // время последней версии коллекции на сервере
const OWNER_KEY="folio-owner";   // чья коллекция лежит в localStorage
let acctMode="in", acctErr="", acctBusy=false;

async function api(path,opt={}){
  let r;
  try{r=await fetch(path,{credentials:"same-origin",...opt,headers:{"content-type":"application/json",...(opt.headers||{})}})}
  catch{throw {code:"net",userMessage:t("e_net")}}
  let j=null; try{j=await r.json()}catch{}
  if(!r.ok) throw {status:r.status,code:j?.error||"http",userMessage:serverErrText(j?.error,r.status)};
  return j;
}
function serverErrText(code,status){
  if(code==="limit") return t("tLimit");
  if(code==="auth"||status===401) return t("tLogin");
  if(code==="busy") return t("tBusy");
  if(code==="refusal") return t("tFail");
  return t("tFail");
}
async function serverInit(){
  if(isClaude||!/^https?:$/.test(location.protocol)) return;
  try{
    const r=await fetch("/api/me",{credentials:"same-origin"});
    if(!r.ok||!(r.headers.get("content-type")||"").includes("json")) return;
    const j=await r.json(); SERVER={invite:!!j.invite,ai:!!j.ai}; ACCOUNT=j.user||null;
  }catch{}
}

/* ---------- ИИ: тот же интерфейс, что у claude.ai (sample(messages,opts) и sample.json(prompt,opts)) ---------- */
function parseLooseJSON(text){
  const s=String(text||"").replace(/^\s*```(?:json)?\s*/i,"").replace(/\s*```\s*$/,"");
  try{return JSON.parse(s)}catch{}
  const a=s.search(/[{[]/), b=Math.max(s.lastIndexOf("}"),s.lastIndexOf("]"));
  if(a>=0&&b>a){try{return JSON.parse(s.slice(a,b+1))}catch{}}
  throw {userMessage:t("tFail")};
}
function serverSample(){
  const s=async(messages,opts={})=>{
    const msgs=typeof messages==="string"?[{role:"user",content:messages}]:messages;
    let r;
    try{r=await fetch("/api/ai",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({messages:msgs,tier:opts.modelTier,stream:true})})}
    catch{throw {code:"net",userMessage:t("e_net")}}
    if(!r.ok){let j=null;try{j=await r.json()}catch{} throw {status:r.status,code:j?.error,userMessage:serverErrText(j?.error,r.status)}}
    // поток событий Claude: собираем текст по кусочкам и показываем его сразу
    const reader=r.body.getReader(), dec=new TextDecoder();
    let buf="", text="", refused=false;
    for(;;){
      const {done,value}=await reader.read(); if(done) break;
      buf+=dec.decode(value,{stream:true});
      let k;
      while((k=buf.indexOf("\n\n"))>=0){
        const chunk=buf.slice(0,k); buf=buf.slice(k+2);
        const line=chunk.split("\n").find(l=>l.startsWith("data:")); if(!line) continue;
        let ev; try{ev=JSON.parse(line.slice(5))}catch{continue}
        if(ev.type==="content_block_delta"&&ev.delta?.type==="text_delta"){text+=ev.delta.text; opts.onText?.({text})}
        else if(ev.type==="message_delta"&&ev.delta?.stop_reason==="refusal") refused=true;
        else if(ev.type==="error") throw {code:ev.error?.type==="overloaded_error"?"rate_limited":"ai",userMessage:ev.error?.type==="overloaded_error"?t("tBusy"):t("tFail")};
      }
    }
    if(refused&&!text) throw {userMessage:t("tFail")};
    return {text};
  };
  s.json=async(prompt,opts={})=>{
    const j=await api("/api/ai",{method:"POST",body:JSON.stringify({messages:[{role:"user",content:prompt}],tier:opts.modelTier})});
    return parseLooseJSON(j.text);
  };
  return s;
}

/* ---------- хранилище: тот же интерфейс, что у документа claude.ai (get() / set()) ---------- */
const serverDoc={
  async get(){const j=await api("/api/data"); serverVer=j.updated||0; return {exists:!!j.data,data:()=>j.data}},
  async set(obj){const j=await api("/api/data",{method:"PUT",body:JSON.stringify(obj)}); serverVer=j.updated||serverVer; try{localStorage.setItem(OWNER_KEY,ACCOUNT?.email||"")}catch{}}
};
// гостевые страницы (добавленные до входа) переносятся в аккаунт, а не теряются
function mergeGuest(remote){
  let owner=null; try{owner=localStorage.getItem(OWNER_KEY)}catch{}
  if(owner) return remote;   // в браузере лежит копия чьего-то аккаунта — не смешиваем
  const have=new Set(remote.pages.map(p=>p.id));
  const extra=S.pages.filter(p=>!have.has(p.id)&&!(p.id==="monet"||p.id==="bach")&&(p.custom||Object.values(p.read||{}).some(Boolean)||p.board?.length));
  const ids=new Set((remote.notes||[]).map(n=>n.id)), notes=(S.notes||[]).filter(n=>!ids.has(n.id));
  if(notes.length) remote.notes=[...notes,...(remote.notes||[])];
  if(extra.length){remote.pages.push(...extra); remote.history=[...(remote.history||[]),...S.history.filter(h=>extra.some(p=>p.id===h.id))]}
  return remote;
}
// вернулся на вкладку — подтягиваем изменения, сделанные на другом устройстве
document.addEventListener("visibilitychange",async()=>{
  if(document.visibilityState!=="visible"||dbDoc!==serverDoc||!serverVer) return;
  try{
    const j=await api("/api/data?since="+serverVer);
    if(j.same||!j.data||!Array.isArray(j.data.pages)) return;
    serverVer=j.updated; S=migrate(j.data); try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}
    render(true); toast(t("tSynced"));
  }catch{}
});

/* ---------- окно входа ---------- */
function acctButton(){
  if(!SERVER) return "";
  if(ACCOUNT) return `<button class="acct in" data-action="acct" title="${esc(ACCOUNT.email)}" aria-label="${esc(t("acctEye")+": "+ACCOUNT.email)}">${esc(ACCOUNT.email[0].toUpperCase())}</button>`;
  return `<button class="acct" data-action="acct">${esc(t("signIn"))}</button>`;
}
function renderAcct(){
  const d=document.getElementById("acct"); if(!d) return;
  if(ACCOUNT){
    d.innerHTML=`<div class="mbody"><span class="eyebrow">${t("acctEye")}</span><h3>${esc(ACCOUNT.email)}</h3><p class="mhint">${t("acctNote")}</p></div>
      <div class="mfoot"><button type="button" class="btn btn-line" data-action="acct-out">${t("acctOut")}</button><button type="button" class="btn btn-ink" data-action="acct-close">OK</button></div>`;
    return;
  }
  const up=acctMode==="up";
  d.innerHTML=`<form id="acctForm" novalidate><div class="mbody"><span class="eyebrow">${t("acctEye")}</span><h3>${t(up?"acctTitleUp":"acctTitleIn")}</h3>
    <div class="f"><label for="aEmail">${t("acctEmail")}</label><input class="input" id="aEmail" type="email" autocomplete="email" required></div>
    <div class="f"><label for="aPass">${t("acctPass")}${up?` · ${t("acctPassHint")}`:""}</label><input class="input" id="aPass" type="password" autocomplete="${up?"new-password":"current-password"}" minlength="8" required></div>
    ${up&&SERVER.invite?`<div class="f"><label for="aInvite">${t("acctInvite")}</label><input class="input" id="aInvite" autocomplete="off" required></div>`:""}
    <p class="acct-err" role="alert">${esc(acctErr)}</p>
    <button type="button" class="linkish" data-action="acct-mode">${t(up?"acctToIn":"acctToUp")}</button></div>
    <div class="mfoot"><span></span><div class="btns"><button type="button" class="btn btn-line" data-action="acct-close">${t("cancel")}</button>
    <button type="submit" class="btn btn-ink" ${acctBusy?"disabled":""}>${acctBusy?t("acctBusy"):t(up?"acctDoUp":"acctDoIn")}</button></div></div></form>`;
}
function openAcct(){acctErr="";renderAcct();const d=document.getElementById("acct");d.showModal();d.querySelector("input")?.focus()}
// пароль растягивается в браузере; на сервер уходит только результат
async function passKey(email,pass){
  const enc=new TextEncoder();
  const base=await crypto.subtle.importKey("raw",enc.encode(pass),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:enc.encode("folio:"+email),iterations:310000},base,256);
  return [...new Uint8Array(bits)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
document.addEventListener("submit",async e=>{
  if(e.target.id!=="acctForm") return;
  e.preventDefault(); if(acctBusy) return;
  const email=document.getElementById("aEmail").value.trim().toLowerCase(), pass=document.getElementById("aPass").value;
  const invite=document.getElementById("aInvite")?.value||"";
  const keep=()=>{const v={e:email,i:invite};renderAcct();document.getElementById("aEmail").value=v.e;const iv=document.getElementById("aInvite");if(iv)iv.value=v.i;document.getElementById("aPass").focus()};
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){acctErr=t("e_email");return keep()}
  if(pass.length<8){acctErr=t("e_short");return keep()}
  acctBusy=true; acctErr=""; keep();
  try{
    const key=await passKey(email,pass);
    const j=await api(acctMode==="up"?"/api/register":"/api/login",{method:"POST",body:JSON.stringify({email,key,invite})});
    ACCOUNT=j.user; acctBusy=false;
    document.getElementById("acct").close();
    await connectAccount(); toast(t("tSignedIn"));
  }catch(err){acctBusy=false; acctErr=["exists","bad","invite","email","many","net"].includes(err.code)?t("e_"+err.code):t("e_net"); keep()}
});
// после входа: загрузить коллекцию из аккаунта (или отправить туда текущую) и включить ИИ
async function connectAccount(){
  dbDoc=serverDoc; sample=SERVER?.ai?serverSample():null;
  try{
    const snap=await dbDoc.get(); const remote=snap.exists?snap.data():null;
    if(remote&&Array.isArray(remote.pages)&&(remote.pages.length||remote.history?.length)){
      S=migrate(mergeGuest(JSON.parse(JSON.stringify(remote))));
      try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}
      save();
    }else{starter();save()}
    bannerKey="";
  }catch{bannerKey="bCloudOff"}
  render(true);
}
document.addEventListener("click",async e=>{
  const a=e.target.closest("[data-action]")?.dataset.action; if(!a||!a.startsWith("acct")) return;
  const d=document.getElementById("acct");
  if(a==="acct") openAcct();
  else if(a==="acct-close") d.close();
  else if(a==="acct-mode"){acctMode=acctMode==="up"?"in":"up";acctErr="";renderAcct();d.querySelector("input")?.focus()}
  else if(a==="acct-out"){
    try{await api("/api/logout",{method:"POST",body:"{}"})}catch{}
    // на общем компьютере после выхода в браузере не должно остаться чужой коллекции
    try{localStorage.removeItem(KEY);localStorage.removeItem(OWNER_KEY)}catch{}
    location.reload();
  }
});
