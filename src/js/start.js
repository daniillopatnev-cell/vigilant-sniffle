/* =====================================================================
   СТАРТ
   ===================================================================== */
// При самом первом открытии в коллекции уже лежат две стартовые страницы, как в макете.
function starter(){
  if(S.pages.length||S.history.length) return;
  const ts=Date.now();
  S.pages=[{id:"monet",addedAt:ts,read:{bio:false,works:false,facts:false},notes:""},
           {id:"bach",addedAt:ts,read:{bio:false,works:false,facts:false},notes:""}];
  S.history=[{t:ts,ev:"starter",type:"add"}];
}
render();
(async()=>{
  // Вне claude.ai (например, на GitHub Pages) ИИ и облака нет: сайт работает на localStorage.
  const use=n=>isClaude?window.claude.use(n).catch(()=>null):Promise.resolve(null);
  const [db,smp,user]=await Promise.all([use("db"),use("sample"),use("user"),serverInit()]);
  // свой сервер (Cloudflare): вошёл — коллекция и ИИ из аккаунта; не вошёл — предлагаем войти
  if(ACCOUNT){await connectAccount();return}
  if(SERVER){starter();save();bannerKey="bSignIn";render(true);return}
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
})();
