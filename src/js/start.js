/* =====================================================================
   СТАРТ
   ===================================================================== */
// При самом первом открытии в коллекции уже лежат две стартовые страницы, как в макете.
function starter(){
  if(S.pages.length||S.history.length) return;
  const ts=Date.now();
  S.pages=[{id:"monet",addedAt:ts,read:{bio:false,works:false,facts:false},board:[]},
           {id:"bach",addedAt:ts,read:{bio:false,works:false,facts:false},board:[]}];
  S.history=[{t:ts,ev:"starter",type:"add"}];
}
// язык из адреса (?lang=uk) — со страниц мастеров в поиске Google
{const l=new URLSearchParams(location.search).get("lang"); if(LANGS[l]&&l!==LANG){LANG=l;try{localStorage.setItem("folio-lang",l)}catch{}}}
// установка как приложения и работа без сети — на своём сайте
if(!isClaude&&location.protocol==="https:"&&"serviceWorker" in navigator) addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
// каталог мастеров — отдельные страницы сайта; на claude.ai и при открытии файла их нет
if(isClaude||!/^https?:$/.test(location.protocol)) document.getElementById("sitefoot")?.remove();
render();
/* Прямая ссылка на мастера: ?m=Q762 (номер в Wikidata) или ?m=monet (стартовая подборка).
   Страницы мастеров для поисковиков (/ru/m/…) ведут сюда кнопкой «Изучать в Folio». */
/* Адрес в строке браузера следует за тем, что открыто: ?m=… — мастер, ?v=notes|library|history — раздел.
   Работают «Назад»/«Вперёд», перезагрузка возвращает туда же, ссылкой можно поделиться. (На claude.ai адрес не трогаем.) */
var routeLock=true;            // пока сайт стартует и открывает адрес из ссылки — адрес не переписываем
function canRoute(){return !isClaude&&/^https?:$/.test(location.protocol)}
function routeOf(){
  if(view==="page"){const p=S.pages.find(x=>x.id===current); if(!p) return ""; return "?m="+encodeURIComponent(M[p.id]?p.id:(p.custom?.wd?.q||p.id))}
  return ["notes","library","history"].includes(view)?"?v="+view:"";
}
function syncURL(){
  if(routeLock!==false||!canRoute()) return;   // до старта (undefined) и во время открытия ссылки — не трогаем
  const want=routeOf();
  if(want!==location.search){try{history.pushState(null,"",location.pathname+want)}catch{}}
}
async function openFromURL(){
  try{
    const u=new URLSearchParams(location.search), m=u.get("m"), v=u.get("v");
    if(!m){ if(["notes","library","history"].includes(v)){view=v;current=null;render()} else if(view!=="home"){view="home";render()} return }
    if(M[m]){addPage(m);return}
    const own=S.pages.find(p=>p.id===m||p.custom?.wd?.q===m);
    if(own){current=own.id;view="page";confirmRemove=false;render();return}
    if(!/^Q\d+$/.test(m)) return;
    const r=await packPage(m,LANG)||await packPage(m,"en");
    if(r) addCustom(r.name,r.disc,false,"",{wd:{q:m,img:r.image||""}});
  }finally{
    routeLock=false;
    if(canRoute()){try{history.replaceState(null,"",location.pathname+routeOf()+location.hash)}catch{}}
  }
}
addEventListener("popstate",()=>{routeLock=true; openFromURL()});
setTimeout(()=>warmLangs(),1500);
(async()=>{
  // Вне claude.ai (например, на GitHub Pages) ИИ и облака нет: сайт работает на localStorage.
  const use=n=>isClaude?window.claude.use(n).catch(()=>null):Promise.resolve(null);
  const [db,smp,user]=await Promise.all([use("db"),use("sample"),use("user"),serverInit()]);
  // свой сервер (Cloudflare): вошёл — коллекция и ИИ из аккаунта; не вошёл — предлагаем войти
  if(ACCOUNT){await connectAccount();openFromURL();return}
  if(SERVER){starter();save();bannerKey=SERVER.ai?"bSignIn":"bSignInNoAI";render(true);openFromURL();return}
  sample=smp;
  const uid=user?await user.id():null;
  if(db&&uid){
    dbDoc=db.collection("data/users/"+uid).doc("foliant");
    const slow=setTimeout(()=>{bannerKey="bSlow";render(true)},10000);
    try{
      const snap=await dbDoc.get(); clearTimeout(slow); bannerKey="";
      const remote=snap.exists?snap.data():null;
      if(remote&&Array.isArray(remote.pages)&&(remote.pages.length||remote.history?.length)){S=migrate(JSON.parse(JSON.stringify(remote)));try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}}
      else{starter();save()}
    }catch{clearTimeout(slow);dbDoc=null;starter();bannerKey="bCloudOff"}
  }else{
    starter();save();
    bannerKey=isClaude?"bNoLogin":"bOffline2";
  }
  render(true);
  openFromURL();
})();
