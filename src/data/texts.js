/* =====================================================================
   ТЕКСТЫ ДЛЯ ЧТЕНИЯ — только произведения в общественном достоянии, на языке оригинала.
   Ключ — id мастера (как в M). lang — язык текста; translatedBy — если это перевод.
   ===================================================================== */
const TEXTS={
shevchenko:[
  {id:"zapovit",y:"1845",lang:"uk",t:{ru:"Завещание («Заповіт»)",uk:"Заповіт",en:"My Testament (Zapovit)"},
   note:{ru:"Написано 25 декабря 1845 года в Переяславе, когда поэт был тяжело болен.",uk:"Написано 25 грудня 1845 року в Переяславі, коли поет був тяжко хворий.",en:"Written on 25 December 1845 in Pereiaslav, when the poet was seriously ill."},
   body:`Як умру, то поховайте
Мене на могилі,
Серед степу широкого,
На Вкраїні милій,
Щоб лани широкополі,
І Дніпро, і кручі
Було видно, було чути,
Як реве ревучий.

Як понесе з України
У синєє море
Кров ворожу... отойді я
І лани, і гори —
Все покину і полину
До самого Бога
Молитися... а до того
Я не знаю Бога.

Поховайте та вставайте,
Кайдани порвіте
І вражою злою кров'ю
Волю окропіте.
І мене в сім'ї великій,
В сім'ї вольній, новій,
Не забудьте пом'янути
Незлим тихим словом.`},
  {id:"sadok",y:"1847",lang:"uk",t:{ru:"«Садок вишневий коло хати»",uk:"«Садок вишневий коло хати»",en:"“A cherry orchard by the house”"},
   note:{ru:"Написано в каземате Петербурга, после ареста по делу Кирилло-Мефодиевского братства.",uk:"Написано в казематі в Петербурзі, після арешту у справі Кирило-Мефодіївського братства.",en:"Written in a St Petersburg prison cell after his arrest in the Cyril and Methodius Brotherhood affair."},
   body:`Садок вишневий коло хати,
Хрущі над вишнями гудуть,
Плугатарі з плугами йдуть,
Співають ідучи дівчата,
А матері вечерять ждуть.

Сім'я вечеря коло хати,
Вечірня зіронька встає.
Дочка вечерять подає,
А мати хоче научати,
Так соловейко не дає.

Поклала мати коло хати
Маленьких діточок своїх;
Сама заснула коло їх.
Затихло все, тілько дівчата
Та соловейко не затих.`},
  {id:"reve",y:"1837",lang:"uk",t:{ru:"«Реве та стогне Дніпр широкий» (начало поэмы «Причинна»)",uk:"«Реве та стогне Дніпр широкий» (початок балади «Причинна»)",en:"“The wide Dnipro roars and moans” (opening of “The Bewitched Woman”)"},
   note:{ru:"Эти строки стали народной песней.",uk:"Ці рядки стали народною піснею.",en:"These lines became a folk song."},
   body:`Реве та стогне Дніпр широкий,
Сердитий вітер завива,
Додолу верби гне високі,
Горами хвилю підійма.
І блідий місяць на ту пору
Із хмари де-де виглядав,
Неначе човен в синім морі,
То виринав, то потопав.
Ще треті півні не співали,
Ніхто ніде не гомонів,
Сичі в гаю перекликались,
Та ясен раз у раз скрипів.`},
  {id:"teche",y:"1848",lang:"uk",t:{ru:"«Тече вода в синє море»",uk:"«Тече вода в синє море»",en:"“The water flows to the blue sea”"},
   note:{ru:"Написано в ссылке, на Косаральском посту у Аральского моря.",uk:"Написано на засланні, на Косаральському посту біля Аральського моря.",en:"Written in exile at the Kos-Aral outpost on the Aral Sea."},
   body:`Тече вода в синє море,
Та не витікає;
Шука козак свою долю,
А долі немає.
Пішов козак світ за очі;
Грає синє море,
Грає серце козацькеє,
А думка говорить:
«Куди ти йдеш, не спитавшись?
На кого покинув
Батька, неньку старенькую,
Молоду дівчину?
На чужині не ті люде —
Тяжко з ними жити!
Ні з ким буде поплакати,
Ні поговорити».
Сидить козак на тім боці,
Грає синє море.
Думав, доля зустрінеться —
Спіткалося горе.
А журавлі летять собі
Додому ключами.
Плаче козак — шляхи биті
Заросли тернами.`},
  {id:"odnakovo",y:"1847",lang:"uk",t:{ru:"«Мені однаково, чи буду»",uk:"«Мені однаково, чи буду»",en:"“It does not touch me, not a whit”"},
   note:{ru:"Из цикла «В казематі», написанного под арестом.",uk:"З циклу «В казематі», написаного під арештом.",en:"From the cycle “In the Casemate”, written under arrest."},
   body:`Мені однаково, чи буду
Я жить в Україні, чи ні.
Чи хто згадає, чи забуде
Мене в снігу на чужині —
Однаковісінько мені.
В неволі виріс між чужими,
І, не оплаканий своїми,
В неволі, плачучи, умру,
І все з собою заберу,
Малого сліду не покину
На нашій славній Україні,
На нашій — не своїй землі.
І не пом'яне батько з сином,
Не скаже синові: «Молись,
Молися, сину: за Вкраїну
Його замучили колись».
Мені однаково, чи буде
Той син молитися, чи ні...
Та не однаково мені,
Як Україну злії люди
Присплять, лукаві, і в огні
Її, окраденую, збудять...
Ох, не однаково мені.`}],
dostoevsky:[
  {id:"crime-ru",y:"1866",lang:"ru",prose:true,t:{ru:"«Преступление и наказание» — начало",uk:"«Злочин і кара» — початок (оригінал)",en:"Crime and Punishment — opening (Russian original)"},
   body:`В начале июля, в чрезвычайно жаркое время, под вечер, один молодой человек вышел из своей каморки, которую нанимал от жильцов в С — м переулке, на улицу и медленно, как бы в нерешимости, отправился к К — ну мосту.

Он благополучно избегнул встречи с своею хозяйкой на лестнице. Каморка его приходилась под самою кровлей высокого пятиэтажного дома и походила более на шкаф, чем на квартиру. Квартирная же хозяйка его, у которой он нанимал эту каморку с обедом и прислугой, помещалась одною лестницей ниже, в отдельной квартире, и каждый раз, при выходе на улицу, ему непременно надо было проходить мимо хозяйкиной кухни, почти всегда настежь отворенной на лестницу. И каждый раз молодой человек, проходя мимо, чувствовал какое-то болезненное и трусливое ощущение, которого стыдился и от которого морщился. Он был должен кругом хозяйке и боялся с нею встретиться.`},
  {id:"crime-en",y:"1914",lang:"en",prose:true,translatedBy:"Constance Garnett",t:{ru:"«Преступление и наказание» — начало, английский перевод",uk:"«Злочин і кара» — початок, англійський переклад",en:"Crime and Punishment — opening"},
   body:`On an exceptionally hot evening early in July a young man came out of the garret in which he lodged in S. Place and walked slowly, as though in hesitation, towards K. bridge.

He had successfully avoided meeting his landlady on the staircase. His garret was under the roof of a high, five-storied house and was more like a cupboard than a room. The landlady who provided him with garret, dinners, and attendance, lived on the floor below, and every time he went out he was obliged to pass her kitchen, the door of which invariably stood open. And each time he passed, the young man had a sick, frightened feeling, which made him scowl and feel ashamed. He was hopelessly in debt to his landlady, and was afraid of meeting her.`}]
};
/* поэты из каталога: ключ — slug английского имени (как у портретов каталога) */
Object.assign(TEXTS,{
"alexander-pushkin":[
  {id:"chudnoe",y:"1825",lang:"ru",t:{ru:"«Я помню чудное мгновенье…» (К***)",uk:"«Я помню чудное мгновенье…» (К***)",en:"“I recall a wondrous moment” (To ***)"},
   note:{ru:"Посвящено Анне Керн.",uk:"Присвячено Анні Керн.",en:"Dedicated to Anna Kern."},
   body:`Я помню чудное мгновенье:
Передо мной явилась ты,
Как мимолетное виденье,
Как гений чистой красоты.

В томленьях грусти безнадежной,
В тревогах шумной суеты,
Звучал мне долго голос нежный
И снились милые черты.

Шли годы. Бурь порыв мятежный
Рассеял прежние мечты,
И я забыл твой голос нежный,
Твои небесные черты.

В глуши, во мраке заточенья
Тянулись тихо дни мои
Без божества, без вдохновенья,
Без слез, без жизни, без любви.

Душе настало пробужденье:
И вот опять явилась ты,
Как мимолетное виденье,
Как гений чистой красоты.

И сердце бьется в упоенье,
И для него воскресли вновь
И божество, и вдохновенье,
И жизнь, и слезы, и любовь.`},
  {id:"lyubil",y:"1829",lang:"ru",t:{ru:"«Я вас любил: любовь ещё, быть может…»",uk:"«Я вас любил: любовь ещё, быть может…»",en:"“I loved you once”"},
   body:`Я вас любил: любовь еще, быть может,
В душе моей угасла не совсем;
Но пусть она вас больше не тревожит;
Я не хочу печалить вас ничем.
Я вас любил безмолвно, безнадежно,
То робостью, то ревностью томим;
Я вас любил так искренно, так нежно,
Как дай вам бог любимой быть другим.`},
  {id:"utro",y:"1829",lang:"ru",t:{ru:"«Зимнее утро»",uk:"«Зимнее утро» («Зимовий ранок»)",en:"“Winter Morning”"},
   body:`Мороз и солнце; день чудесный!
Еще ты дремлешь, друг прелестный —
Пора, красавица, проснись:
Открой сомкнуты негой взоры
Навстречу северной Авроры,
Звездою севера явись!

Вечор, ты помнишь, вьюга злилась,
На мутном небе мгла носилась;
Луна, как бледное пятно,
Сквозь тучи мрачные желтела,
И ты печальная сидела —
А нынче... погляди в окно:

Под голубыми небесами
Великолепными коврами,
Блестя на солнце, снег лежит;
Прозрачный лес один чернеет,
И ель сквозь иней зеленеет,
И речка подо льдом блестит.

Вся комната янтарным блеском
Озарена. Веселым треском
Трещит затопленная печь.
Приятно думать у лежанки.
Но знаешь: не велеть ли в санки
Кобылку бурую запречь?

Скользя по утреннему снегу,
Друг милый, предадимся бегу
Нетерпеливого коня
И навестим поля пустые,
Леса, недавно столь густые,
И берег, милый для меня.`}],
"mikhail-lermontov":[
  {id:"parus",y:"1832",lang:"ru",t:{ru:"«Парус»",uk:"«Парус» («Вітрило»)",en:"“The Sail”"},
   body:`Белеет парус одинокой
В тумане моря голубом!..
Что ищет он в стране далекой?
Что кинул он в краю родном?..

Играют волны — ветер свищет,
И мачта гнется и скрыпит...
Увы! он счастия не ищет
И не от счастия бежит!

Под ним струя светлей лазури,
Над ним луч солнца золотой...
А он, мятежный, просит бури,
Как будто в бурях есть покой!`}],
"william-shakespeare":[
  {id:"s18",y:"1609",lang:"en",t:{ru:"Сонет 18",uk:"Сонет 18",en:"Sonnet 18"},
   body:`Shall I compare thee to a summer's day?
Thou art more lovely and more temperate:
Rough winds do shake the darling buds of May,
And summer's lease hath all too short a date;
Sometime too hot the eye of heaven shines,
And often is his gold complexion dimm'd;
And every fair from fair sometime declines,
By chance or nature's changing course untrimm'd;
But thy eternal summer shall not fade,
Nor lose possession of that fair thou ow'st;
Nor shall Death brag thou wander'st in his shade,
When in eternal lines to time thou grow'st:
So long as men can breathe or eyes can see,
So long lives this, and this gives life to thee.`},
  {id:"s130",y:"1609",lang:"en",t:{ru:"Сонет 130",uk:"Сонет 130",en:"Sonnet 130"},
   body:`My mistress' eyes are nothing like the sun;
Coral is far more red than her lips' red;
If snow be white, why then her breasts are dun;
If hairs be wires, black wires grow on her head.
I have seen roses damask'd, red and white,
But no such roses see I in her cheeks;
And in some perfumes is there more delight
Than in the breath that from my mistress reeks.
I love to hear her speak, yet well I know
That music hath a far more pleasing sound;
I grant I never saw a goddess go;
My mistress, when she walks, treads on the ground:
And yet, by heaven, I think my love as rare
As any she belied with false compare.`}],
"george-byron":[
  {id:"beauty",y:"1814",lang:"en",t:{ru:"«Она идёт во всей красе» (She Walks in Beauty)",uk:"«Вона іде у всій красі» (She Walks in Beauty)",en:"She Walks in Beauty"},
   body:`She walks in beauty, like the night
Of cloudless climes and starry skies;
And all that's best of dark and bright
Meet in her aspect and her eyes;
Thus mellowed to that tender light
Which heaven to gaudy day denies.

One shade the more, one ray the less,
Had half impaired the nameless grace
Which waves in every raven tress,
Or softly lightens o'er her face;
Where thoughts serenely sweet express,
How pure, how dear their dwelling-place.

And on that cheek, and o'er that brow,
So soft, so calm, yet eloquent,
The smiles that win, the tints that glow,
But tell of days in goodness spent,
A mind at peace with all below,
A heart whose love is innocent!`}],
"william-wordsworth":[
  {id:"daffodils",y:"1807",lang:"en",t:{ru:"«Нарциссы» (I Wandered Lonely as a Cloud)",uk:"«Нарциси» (I Wandered Lonely as a Cloud)",en:"I Wandered Lonely as a Cloud"},
   body:`I wandered lonely as a cloud
That floats on high o'er vales and hills,
When all at once I saw a crowd,
A host, of golden daffodils;
Beside the lake, beneath the trees,
Fluttering and dancing in the breeze.

Continuous as the stars that shine
And twinkle on the milky way,
They stretched in never-ending line
Along the margin of a bay:
Ten thousand saw I at a glance,
Tossing their heads in sprightly dance.

The waves beside them danced; but they
Out-did the sparkling waves in glee:
A poet could not but be gay,
In such a jocund company:
I gazed—and gazed—but little thought
What wealth the show to me had brought:

For oft, when on my couch I lie
In vacant or in pensive mood,
They flash upon that inward eye
Which is the bliss of solitude;
And then my heart with pleasure fills,
And dances with the daffodils.`}],
"john-keats":[
  {id:"endymion",y:"1818",lang:"en",t:{ru:"«Эндимион» — начало",uk:"«Ендіміон» — початок",en:"Endymion — opening lines"},
   body:`A thing of beauty is a joy for ever:
Its loveliness increases; it will never
Pass into nothingness; but still will keep
A bower quiet for us, and a sleep
Full of sweet dreams, and health, and quiet breathing.`}],
"johann-wolfgang-von-goethe":[
  {id:"nachtlied",y:"1780",lang:"de",t:{ru:"«Ночная песнь странника» (Wandrers Nachtlied II)",uk:"«Нічна пісня мандрівника» (Wandrers Nachtlied II)",en:"Wanderer’s Nightsong II"},
   note:{ru:"Гёте написал эти строки карандашом на стене охотничьего домика на горе Кикельхан.",uk:"Ґете написав ці рядки олівцем на стіні мисливського будиночка на горі Кікельган.",en:"Goethe wrote these lines in pencil on the wall of a hunting lodge on the Kickelhahn hill."},
   body:`Über allen Gipfeln
Ist Ruh,
In allen Wipfeln
Spürest du
Kaum einen Hauch;
Die Vögelein schweigen im Walde.
Warte nur, balde
Ruhest du auch.`}],
"heinrich-heine":[
  {id:"fichtenbaum",y:"1827",lang:"de",t:{ru:"«Сосна» (Ein Fichtenbaum steht einsam)",uk:"«Сосна» (Ein Fichtenbaum steht einsam)",en:"“A spruce stands lonely”"},
   note:{ru:"Это стихотворение перевёл Лермонтов: «На севере диком стоит одиноко…».",uk:"Цей вірш переклав Лермонтов: «На севере диком стоит одиноко…».",en:"Lermontov famously translated it into Russian."},
   body:`Ein Fichtenbaum steht einsam
Im Norden auf kahler Höh'.
Ihn schläfert; mit weißer Decke
Umhüllen ihn Eis und Schnee.

Er träumt von einer Palme,
Die, fern im Morgenland,
Einsam und schweigend trauert
Auf brennender Felsenwand.`}]
});
/* «Бібліотека»: самые известные тексты в порядке известности [ключ автора, id текста] */
const FAMOUS=[["shevchenko","zapovit"],["alexander-pushkin","chudnoe"],["william-shakespeare","s18"],["shevchenko","reve"],["alexander-pushkin","lyubil"],
  ["mikhail-lermontov","parus"],["johann-wolfgang-von-goethe","nachtlied"],["shevchenko","sadok"],["george-byron","beauty"],["william-wordsworth","daffodils"],
  ["dostoevsky","crime-ru"],["alexander-pushkin","utro"],["shevchenko","teche"],["william-shakespeare","s130"],["heinrich-heine","fichtenbaum"],
  ["shevchenko","odnakovo"],["john-keats","endymion"],["dostoevsky","crime-en"]];
// у кого тексты ещё под авторским правом — показываем пояснение вместо текстов
const TEXTS_COPYRIGHT={akhmatova:true};
const WIKISOURCE=(lang,name)=>`https://${lang}.wikisource.org/w/index.php?search=${encodeURIComponent(name)}`;
