/* =====================================================================
   МУЗЫКА: фрагменты известных произведений, сыгранные в браузере по нотам
   Запись нот: "Нота:длительность" (в долях), "_" — пауза, "C4+E4" — аккорд, "|" — тактовая черта (для чтения).
   ===================================================================== */
function preludeC(){ // Бах, Прелюдия до мажор BWV 846, такты 1–19
  const bars=[["C4","E4","G4","C5","E5"],["C4","D4","A4","D5","F5"],["B3","D4","G4","D5","F5"],["C4","E4","G4","C5","E5"],["C4","E4","A4","E5","A5"],
    ["C4","D4","F#4","A4","D5"],["B3","D4","G4","D5","G5"],["B3","C4","E4","G4","C5"],["A3","C4","E4","G4","C5"],["D3","A3","D4","F#4","C5"],
    ["G3","B3","D4","G4","B4"],["G3","Bb3","E4","G4","C#5"],["F3","A3","D4","A4","D5"],["F3","Ab3","D4","F4","B4"],["E3","G3","C4","G4","C5"],
    ["E3","F3","A3","C4","F4"],["D3","F3","A3","C4","F4"],["G2","D3","G3","B3","F4"],["C3","E3","G3","C4","E4"]];
  let lo="",mid="",hi="";
  for(const [a,b,c,d,e] of bars) for(let h=0;h<2;h++){lo+=` ${a}:2`;mid+=` _:.25 ${b}:1.75`;hi+=` _:.5 ${c}:.25 ${d}:.25 ${e}:.25 ${c}:.25 ${d}:.25 ${e}:.25`}
  lo+=" C3+C2:4"; mid+=" G3+C4:4"; hi+=" E4+C5:4";
  return [{i:"piano",g:.5,s:lo},{i:"piano",g:.42,s:mid},{i:"piano",g:.38,s:hi}];
}
const TRACKS={
  bach:[
    {t:{ru:"Прелюдия до мажор, BWV 846",uk:"Прелюдія до мажор, BWV 846",en:"Prelude in C major, BWV 846"},y:"1722",inst:"piano",bpm:72,
     q:"Bach Prelude in C major BWV 846",v:preludeC()},
    {t:{ru:"Токката и фуга ре минор, BWV 565 — начало",uk:"Токата і фуга ре мінор, BWV 565 — початок",en:"Toccata and Fugue in D minor, BWV 565 — opening"},y:{ru:"ок. 1704",uk:"бл. 1704",en:"c. 1704"},inst:"organ",bpm:60,
     q:"Bach Toccata and Fugue in D minor BWV 565",v:[
      {i:"organ",g:.45,s:"A5:.125 G5:.125 A5:1.5 _:.5 G5:.125 F5:.125 E5:.125 D5:.125 C#5:.75 D5:2.5 _:1 | A4:.125 G4:.125 A4:1.5 _:.5 E4:.25 F4:.25 C#4:.75 D4:2.5 _:1 | A3:.125 G3:.125 A3:1.5 _:.5 G3:.125 F3:.125 E3:.125 D3:.125 C#3:.75 D3:3 _:.5 | C#4+E4+G4+Bb4:3 D3+A3+D4:4"},
      {i:"organ",g:.4,s:"_:21 D2:7"}]}],
  tchaikovsky:[
    {t:{ru:"«Лебединое озеро» — тема лебедей",uk:"«Лебедине озеро» — тема лебедів",en:"Swan Lake — the swan theme"},y:"1876",inst:"oboe",bpm:66,
     q:"Tchaikovsky Swan Lake scene theme",v:[
      {i:"oboe",g:.5,s:"F#5:4 | B4:1 C#5:1 D5:1 E5:1 | F#5:3 D5:1 | F#5:3 D5:1 | F#5:3 B4:1 | D5:1 B4:1 G4:1 D5:1 | B4:4"},
      {i:"strings",g:.22,s:"B3+D4+F#4:4 | B3+D4+F#4:4 | B3+D4+F#4:4 | B3+D4+F#4:4 | B3+D4+F#4:4 | G3+B3+D4:4 | B3+D4+F#4:4"},
      {i:"strings",g:.25,s:"B2:20 G2:4 B2:4"}]}],
  beethoven:[
    {t:{ru:"«К Элизе»",uk:"«До Елізи»",en:"Für Elise"},y:"1810",inst:"piano",bpm:66,q:"Beethoven Für Elise",v:[
      {i:"piano",g:.5,s:"E5:.25 D#5:.25 | E5:.25 D#5:.25 E5:.25 B4:.25 D5:.25 C5:.25 | A4:.5 _:.25 C4:.25 E4:.25 A4:.25 | B4:.5 _:.25 E4:.25 G#4:.25 B4:.25 | C5:.5 _:.25 E4:.25 E5:.25 D#5:.25 | E5:.25 D#5:.25 E5:.25 B4:.25 D5:.25 C5:.25 | A4:.5 _:.25 C4:.25 E4:.25 A4:.25 | B4:.5 _:.25 E4:.25 C5:.25 B4:.25 | A4:2"},
      {i:"piano",g:.4,s:"_:2 | A2:.25 E3:.25 A3:.25 _:.75 | E2:.25 E3:.25 G#3:.25 _:.75 | A2:.25 E3:.25 A3:.25 _:.75 | _:1.5 | A2:.25 E3:.25 A3:.25 _:.75 | E2:.25 E3:.25 G#3:.25 _:.75 | A2:.25 E3:.25 A3:1.75"}]},
    {t:{ru:"Симфония № 5 — главный мотив",uk:"Симфонія № 5 — головний мотив",en:"Symphony No. 5 — the opening motif"},y:"1808",inst:"strings",bpm:200,q:"Beethoven Symphony No. 5 first movement",v:[
      {i:"violin",g:.45,s:"_:.5 G4+G5:.5 G4+G5:.5 G4+G5:.5 | Eb4+Eb5:6 | _:.5 F4+F5:.5 F4+F5:.5 F4+F5:.5 | D4+D5:8"},
      {i:"strings",g:.4,s:"_:.5 G3:.5 G3:.5 G3:.5 | Eb3:6 | _:.5 F3:.5 F3:.5 F3:.5 | D3:8"}]},
    {t:{ru:"Симфония № 9 — «Ода к радости»",uk:"Симфонія № 9 — «Ода до радості»",en:"Symphony No. 9 — “Ode to Joy”"},y:"1824",inst:"strings",bpm:112,q:"Beethoven Symphony No. 9 Ode to Joy",v:[
      {i:"violin",g:.45,s:"F#5:1 F#5:1 G5:1 A5:1 | A5:1 G5:1 F#5:1 E5:1 | D5:1 D5:1 E5:1 F#5:1 | F#5:1.5 E5:.5 E5:2 | F#5:1 F#5:1 G5:1 A5:1 | A5:1 G5:1 F#5:1 E5:1 | D5:1 D5:1 E5:1 F#5:1 | E5:1.5 D5:.5 D5:2"},
      {i:"strings",g:.3,s:"D3+A3:4 | A2+E3:4 | D3+A3:4 | A2+E3:4 | D3+A3:4 | A2+E3:4 | D3+A3:4 | A2+E3:2 D3+A3:2"}]}],
  mozart:[
    {t:{ru:"«Маленькая ночная серенада»",uk:"«Маленька нічна серенада»",en:"Eine kleine Nachtmusik"},y:"1787",inst:"strings",bpm:132,q:"Mozart Eine kleine Nachtmusik",v:[
      {i:"violin",g:.45,s:"G4:1 _:.5 D4:.5 G4:1 _:.5 D4:.5 | G4:.5 D4:.5 G4:.5 B4:.5 D5:2 | C5:1 _:.5 A4:.5 C5:1 _:.5 A4:.5 | C5:.5 A4:.5 F#4:.5 A4:.5 D4:2"},
      {i:"strings",g:.3,s:"G3:1 _:.5 D3:.5 G3:1 _:.5 D3:.5 | G3:2 G3:2 | D3:1 _:1 D3:1 _:1 | D3:2 D3:2"}]},
    {t:{ru:"Турецкий марш (Рондо alla turca)",uk:"Турецький марш (Рондо alla turca)",en:"Rondo alla Turca"},y:{ru:"ок. 1783",uk:"бл. 1783",en:"c. 1783"},inst:"piano",bpm:116,q:"Mozart Rondo alla Turca",v:[
      {i:"piano",g:.45,s:"B4:.25 A4:.25 G#4:.25 A4:.25 C5:1 | D5:.25 C5:.25 B4:.25 C5:.25 E5:1 | F5:.25 E5:.25 D#5:.25 E5:.25 B5:.25 A5:.25 G#5:.25 A5:.25 | B5:.25 A5:.25 G#5:.25 A5:.25 C6:1 | A5:.5 C6:.5 | B5:.5 A5:.5 G5:.5 A5:.5 | B5:.5 A5:.5 G5:.5 A5:.5 | B5:.5 A5:.5 G5:.5 F#5:.5 | E5:2"},
      {i:"piano",g:.32,s:"_:1 A3+C4+E4:.5 A3+C4+E4:.5 | _:1 A3+C4+E4:.5 A3+C4+E4:.5 | _:2 | _:1 A3+C4+E4:.5 A3+C4+E4:.5 | _:1 | C4+E4:.5 _:.5 C4+E4:.5 _:.5 | G3+B3:.5 _:.5 G3+B3:.5 _:.5 | B3+D#4:.5 _:.5 B3+D#4:.5 _:.5 | E3+B3+E4:2"}]}],
  vivaldi:[
    {t:{ru:"«Времена года»: «Весна» — начало",uk:"«Пори року»: «Весна» — початок",en:"The Four Seasons: “Spring” — opening"},y:"1725",inst:"violin",bpm:100,q:"Vivaldi Four Seasons Spring Allegro",v:[
      {i:"violin",g:.45,s:"E5:.5 | G#5:.5 G#5:.5 G#5:.5 F#5:.25 E5:.25 B5:1.5 B5:.25 A5:.25 | G#5:.5 G#5:.5 G#5:.5 F#5:.25 E5:.25 B5:1.5 B5:.25 A5:.25 | G#5:.5 G#5:.5 G#5:.5 F#5:.25 E5:.25 B5:1.5 B5:.25 A5:.25 | G#5:.5 G#5:.5 G#5:.5 F#5:.25 E5:.25 B5:2 | E5+G#5+B5:2"},
      {i:"strings",g:.25,s:"_:.5 | E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 | E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 | E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 | E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 | E2+E3:2"}],
     dyn:[[0,1],[8.5,.45],[16.5,1]]}],
  grieg:[
    {t:{ru:"«В пещере горного короля» («Пер Гюнт»)",uk:"«У печері гірського короля» («Пер Ґюнт»)",en:"In the Hall of the Mountain King (Peer Gynt)"},y:"1875",inst:"strings",bpm:120,q:"Grieg In the Hall of the Mountain King",v:[
      {i:"strings",g:.68,st:.55,s:"B2:0.5 C#3:0.5 D3:0.5 E3:0.5 F#3:0.5 D3:0.5 F#3:1.0 F3:0.5 C#3:0.5 F3:1.0 E3:0.5 C3:0.5 E3:1.0 B2:0.5 C#3:0.5 D3:0.5 E3:0.5 F#3:0.5 D3:0.5 F#3:0.5 B3:0.5 A3:0.5 F#3:0.5 D3:0.5 F#3:0.5 A3:2.0 B3:0.375 C#4:0.375 D4:0.375 E4:0.375 F#4:0.375 D4:0.375 F#4:0.75 F4:0.375 C#4:0.375 F4:0.75 E4:0.375 C4:0.375 E4:0.75 B3:0.375 C#4:0.375 D4:0.375 E4:0.375 F#4:0.375 D4:0.375 F#4:0.375 B4:0.375 A4:0.375 F#4:0.375 D4:0.375 F#4:0.375 A4:1.5 B4:0.25 C#5:0.25 D5:0.25 E5:0.25 F#5:0.25 D5:0.25 F#5:0.5 F5:0.25 C#5:0.25 F5:0.5 E5:0.25 C5:0.25 E5:0.5 B4:0.25 C#5:0.25 D5:0.25 E5:0.25 F#5:0.25 D5:0.25 F#5:0.25 B5:0.25 A5:0.25 F#5:0.25 D5:0.25 F#5:0.25 A5:1.0"},
      {i:"piano",g:.35,st:.5,s:"_:28 B3:0.25 C#4:0.25 D4:0.25 E4:0.25 F#4:0.25 D4:0.25 F#4:0.5 F4:0.25 C#4:0.25 F4:0.5 E4:0.25 C4:0.25 E4:0.5 B3:0.25 C#4:0.25 D4:0.25 E4:0.25 F#4:0.25 D4:0.25 F#4:0.25 B4:0.25 A4:0.25 F#4:0.25 D4:0.25 F#4:0.25 A4:1.0"}]}],
  rimsky:[
    {t:{ru:"«Полёт шмеля» («Сказка о царе Салтане»)",uk:"«Політ джмеля» («Казка про царя Салтана»)",en:"Flight of the Bumblebee (The Tale of Tsar Saltan)"},y:"1900",inst:"violin",bpm:150,q:"Rimsky-Korsakov Flight of the Bumblebee",v:[
      {i:"violin",g:.42,s:"E6:.25 D#6:.25 D6:.25 C#6:.25 D6:.25 C#6:.25 C6:.25 B5:.25 C6:.25 B5:.25 Bb5:.25 A5:.25 G#5:.25 G5:.25 F#5:.25 F5:.25 E5:.25 D#5:.25 D5:.25 C#5:.25 D5:.25 C#5:.25 C5:.25 B4:.25 C5:.25 B4:.25 Bb4:.25 A4:.25 G#4:.25 G4:.25 F#4:.25 F4:.25 E4:.25 F4:.25 E4:.25 D#4:.25 E4:.25 F4:.25 E4:.25 D#4:.25 E4:.25 F4:.25 E4:.25 D#4:.25 E4:.25 F4:.25 E4:.25 D#4:.25 E4+E5:1"},
      {i:"strings",g:.2,s:"A2+E3:8 E2+B2:4 A2+E3:1"}]}],
  satie:[
    {t:{ru:"«Гимнопедия № 1»",uk:"«Гімнопедія № 1»",en:"Gymnopédie No. 1"},y:"1888",inst:"piano",bpm:72,q:"Satie Gymnopedie No 1",v:[
      {i:"piano",g:.42,s:"G2:1 B3+D4+F#4:2 | D2:1 A3+C#4+F#4:2 | G2:1 B3+D4+F#4:2 | D2:1 A3+C#4+F#4:2 | G2:1 B3+D4+F#4:2 | D2:1 A3+C#4+F#4:2 | G2:1 B3+D4+F#4:2 | D2:1 A3+C#4+F#4:2 | G2:1 B3+D4+F#4:2 | D2:1 A3+C#4+F#4:2 | G2:1 B3+D4+F#4:2 | D2:1 A3+C#4+F#4:2"},
      {i:"piano",g:.5,s:"_:12 | _:1 F#5:1 A5:1 | G5:1 F#5:1 C#5:1 | B4:1 C#5:1 D5:1 | A4:3 | F#4:3 | F#4:3 | F#4:3 | F#4:3"}]}],
  leontovych:[
    {t:{ru:"«Щедрик»",uk:"«Щедрик»",en:"Shchedryk (Carol of the Bells)"},y:"1916",inst:"choir",bpm:150,q:"Leontovych Shchedryk",v:[
      {i:"choir",g:.42,s:Array(16).fill("Bb4:1 A4:.5 Bb4:.5 G4:1").join(" | ")},
      {i:"choir",g:.3,s:"_:12 "+Array(3).fill("G3:3 F3:3 Eb3:3 D3:3").join(" ")},
      {i:"choir",g:.22,s:"_:24 "+Array(8).fill("Bb5:1 A5:.5 Bb5:.5 G5:1").join(" ")}]}]
};
// мастера из каталога, для которых есть фрагменты
const TRACK_BY_EN={"Ludwig van Beethoven":"beethoven","Wolfgang Amadeus Mozart":"mozart","Antonio Vivaldi":"vivaldi","Mykola Leontovych":"leontovych","Edvard Grieg":"grieg","Nikolai Rimsky-Korsakov":"rimsky","Erik Satie":"satie"};
function trackKey(p){
  if(TRACKS[p.id]) return p.id;
  if(!p.custom) return null;
  const names=[p.custom.seedName,...Object.values(p.custom.i18n||{}).map(x=>x?.name)].filter(Boolean).map(norm);
  const c=CATALOG.find(c=>TRACK_BY_EN[c.en]&&[c.ru,c.uk,c.en].some(n=>names.includes(norm(n))));
  if(c) return TRACK_BY_EN[c.en];
  // настоящие записи с Wikimedia Commons для композиторов мировой базы (data/music) — раньше, чем ноты от ИИ
  if(recsOf(p)?.length) return "r:"+p.id;
  return p.custom.tracks?.length?"c:"+p.id:null;
}

