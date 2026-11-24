/* ---------- каталог известных имён для поиска (страницу собирает ИИ) ---------- */
const C=(d,g,ru,uk,en)=>({d,g,ru,uk,en});
const CATALOG=[
  C("art","renaissance","Леонардо да Винчи","Леонардо да Вінчі","Leonardo da Vinci"),C("art","renaissance","Микеланджело","Мікеланджело","Michelangelo"),C("art","renaissance","Рафаэль","Рафаель","Raphael"),
  C("art","baroque","Караваджо","Караваджо","Caravaggio"),C("art","baroque","Рембрандт","Рембрандт","Rembrandt"),C("art","baroque","Ян Вермеер","Ян Вермеєр","Johannes Vermeer"),
  C("art","romanticism","Франсиско Гойя","Франсіско Гойя","Francisco Goya"),C("art","romanticism","Уильям Тёрнер","Вільям Тернер","J. M. W. Turner"),C("art","romanticism","Иван Айвазовский","Іван Айвазовський","Ivan Aivazovsky"),
  C("art","realism","Илья Репин","Ілля Рєпін","Ilya Repin"),C("art","realism","Архип Куинджи","Архип Куїнджі","Arkhip Kuindzhi"),
  C("art","impressionism","Огюст Ренуар","Оґюст Ренуар","Pierre-Auguste Renoir"),C("art","impressionism","Эдгар Дега","Едґар Деґа","Edgar Degas"),
  C("art","postimpressionism","Поль Сезанн","Поль Сезанн","Paul Cézanne"),C("art","postimpressionism","Поль Гоген","Поль Ґоґен","Paul Gauguin"),
  C("art","ukiyoe","Утагава Хиросигэ","Утаґава Хіросіґе","Utagawa Hiroshige"),
  C("art","artnouveau","Густав Климт","Густав Клімт","Gustav Klimt"),C("art","expressionism","Эдвард Мунк","Едвард Мунк","Edvard Munch"),
  C("art","avantgarde","Казимир Малевич","Казимир Малевич","Kazimir Malevich"),C("art","avantgarde","Василий Кандинский","Василь Кандинський","Wassily Kandinsky"),
  C("art","avantgarde","Марк Шагал","Марк Шагал","Marc Chagall"),C("art","avantgarde","Пабло Пикассо","Пабло Пікассо","Pablo Picasso"),C("art","avantgarde","Анри Матисс","Анрі Матісс","Henri Matisse"),
  C("art","surrealism","Сальвадор Дали","Сальвадор Далі","Salvador Dalí"),C("art","surrealism","Рене Магритт","Рене Магрітт","René Magritte"),
  C("art","naive","Мария Приймаченко","Марія Приймаченко","Maria Prymachenko"),C("art","popart","Энди Уорхол","Енді Ворхол","Andy Warhol"),
  C("lit","renaissance","Данте Алигьери","Данте Аліґ’єрі","Dante Alighieri"),C("lit","renaissance","Уильям Шекспир","Вільям Шекспір","William Shakespeare"),C("lit","renaissance","Мигель де Сервантес","Мігель де Сервантес","Miguel de Cervantes"),
  C("lit","baroque","Григорий Сковорода","Григорій Сковорода","Hryhorii Skovoroda"),C("lit","classicism","Иоганн Вольфганг Гёте","Йоганн Вольфганг Ґете","Johann Wolfgang von Goethe"),
  C("lit","romanticism","Джордж Байрон","Джордж Байрон","George Byron"),C("lit","romanticism","Александр Пушкин","Олександр Пушкін","Alexander Pushkin"),C("lit","romanticism","Виктор Гюго","Віктор Гюго","Victor Hugo"),
  C("lit","realism","Джейн Остин","Джейн Остін","Jane Austen"),C("lit","realism","Николай Гоголь","Микола Гоголь","Nikolai Gogol"),C("lit","realism","Чарльз Диккенс","Чарльз Дікенс","Charles Dickens"),
  C("lit","realism","Лев Толстой","Лев Толстой","Leo Tolstoy"),C("lit","realism","Иван Франко","Іван Франко","Ivan Franko"),C("lit","realism","Антон Чехов","Антон Чехов","Anton Chekhov"),
  C("lit","impressionism","Михаил Коцюбинский","Михайло Коцюбинський","Mykhailo Kotsiubynsky"),
  C("lit","modernism","Леся Украинка","Леся Українка","Lesya Ukrainka"),C("lit","modernism","Франц Кафка","Франц Кафка","Franz Kafka"),C("lit","modernism","Вирджиния Вулф","Вірджинія Вулф","Virginia Woolf"),
  C("lit","modernism","Михаил Булгаков","Михайло Булгаков","Mikhail Bulgakov"),C("lit","modernism","Эрнест Хемингуэй","Ернест Гемінґвей","Ernest Hemingway"),
  C("lit","magicrealism","Габриэль Гарсиа Маркес","Ґабріель Ґарсія Маркес","Gabriel García Márquez"),C("lit","contemporary","Лина Костенко","Ліна Костенко","Lina Kostenko"),
  C("music","baroque","Антонио Вивальди","Антоніо Вівальді","Antonio Vivaldi"),C("music","baroque","Георг Фридрих Гендель","Георг Фрідріх Гендель","George Frideric Handel"),
  C("music","classicism","Йозеф Гайдн","Йозеф Гайдн","Joseph Haydn"),C("music","classicism","Вольфганг Амадей Моцарт","Вольфганг Амадей Моцарт","Wolfgang Amadeus Mozart"),C("music","classicism","Людвиг ван Бетховен","Людвіг ван Бетховен","Ludwig van Beethoven"),
  C("music","romanticism","Франц Шуберт","Франц Шуберт","Franz Schubert"),C("music","romanticism","Фредерик Шопен","Фридерик Шопен","Frédéric Chopin"),C("music","romanticism","Ференц Лист","Ференц Ліст","Franz Liszt"),
  C("music","romanticism","Рихард Вагнер","Ріхард Ваґнер","Richard Wagner"),C("music","romanticism","Джузеппе Верди","Джузеппе Верді","Giuseppe Verdi"),C("music","romanticism","Николай Лысенко","Микола Лисенко","Mykola Lysenko"),
  C("music","romanticism","Сергей Рахманинов","Сергій Рахманінов","Sergei Rachmaninoff"),C("music","impressionism","Клод Дебюсси","Клод Дебюссі","Claude Debussy"),
  C("music","modernism","Игорь Стравинский","Ігор Стравінський","Igor Stravinsky"),C("music","modernism","Сергей Прокофьев","Сергій Прокоф’єв","Sergei Prokofiev"),
  C("music","contemporary","Мирослав Скорик","Мирослав Скорик","Myroslav Skoryk"),C("music","contemporary","Валентин Сильвестров","Валентин Сильвестров","Valentin Silvestrov"),
  /* живопись — расширение */
  C("art","renaissance","Ян ван Эйк","Ян ван Ейк","Jan van Eyck"),C("art","renaissance","Сандро Боттичелли","Сандро Боттічеллі","Sandro Botticelli"),C("art","renaissance","Альбрехт Дюрер","Альбрехт Дюрер","Albrecht Dürer"),
  C("art","renaissance","Тициан","Тіціан","Titian"),C("art","renaissance","Иероним Босх","Ієронім Босх","Hieronymus Bosch"),C("art","renaissance","Питер Брейгель Старший","Пітер Брейгель Старший","Pieter Bruegel the Elder"),
  C("art","baroque","Питер Пауль Рубенс","Пітер Пауль Рубенс","Peter Paul Rubens"),C("art","baroque","Диего Веласкес","Дієго Веласкес","Diego Velázquez"),
  C("art","classicism","Жак-Луи Давид","Жак-Луї Давид","Jacques-Louis David"),
  C("art","romanticism","Каспар Давид Фридрих","Каспар Давид Фрідріх","Caspar David Friedrich"),C("art","romanticism","Эжен Делакруа","Ежен Делакруа","Eugène Delacroix"),
  C("art","realism","Гюстав Курбе","Ґюстав Курбе","Gustave Courbet"),C("art","realism","Иван Шишкин","Іван Шишкін","Ivan Shishkin"),C("art","realism","Исаак Левитан","Ісаак Левітан","Isaac Levitan"),
  C("art","impressionism","Камиль Писсарро","Каміль Піссарро","Camille Pissarro"),C("art","impressionism","Берта Моризо","Берта Морізо","Berthe Morisot"),
  C("art","postimpressionism","Жорж Сёра","Жорж Сера","Georges Seurat"),C("art","postimpressionism","Анри де Тулуз-Лотрек","Анрі де Тулуз-Лотрек","Henri de Toulouse-Lautrec"),
  C("art","ukiyoe","Китагава Утамаро","Кітаґава Утамаро","Kitagawa Utamaro"),
  C("art","artnouveau","Альфонс Муха","Альфонс Муха","Alphonse Mucha"),C("art","artnouveau","Георгий Нарбут","Георгій Нарбут","Heorhiy Narbut"),
  C("art","expressionism","Эгон Шиле","Еґон Шіле","Egon Schiele"),C("art","expressionism","Джексон Поллок","Джексон Поллок","Jackson Pollock"),C("art","expressionism","Марк Ротко","Марк Ротко","Mark Rothko"),
  C("art","avantgarde","Александра Экстер","Олександра Екстер","Aleksandra Ekster"),C("art","avantgarde","Александр Архипенко","Олександр Архипенко","Alexander Archipenko"),C("art","avantgarde","Давид Бурлюк","Давид Бурлюк","David Burliuk"),
  C("art","avantgarde","Амедео Модильяни","Амедео Модільяні","Amedeo Modigliani"),C("art","surrealism","Жоан Миро","Жоан Міро","Joan Miró"),
  C("art","naive","Екатерина Билокур","Катерина Білокур","Kateryna Bilokur"),C("art","naive","Нико Пиросмани","Ніко Піросмані","Niko Pirosmani"),C("art","naive","Анри Руссо","Анрі Руссо","Henri Rousseau"),
  C("art","popart","Рой Лихтенштейн","Рой Ліхтенштейн","Roy Lichtenstein"),C("art","contemporary","Иван Марчук","Іван Марчук","Ivan Marchuk"),
  /* литература — расширение */
  C("lit","antiquity","Гомер","Гомер","Homer"),C("lit","antiquity","Софокл","Софокл","Sophocles"),C("lit","antiquity","Овидий","Овідій","Ovid"),
  C("lit","classicism","Мольер","Мольєр","Molière"),C("lit","classicism","Вольтер","Вольтер","Voltaire"),C("lit","classicism","Иван Котляревский","Іван Котляревський","Ivan Kotliarevsky"),
  C("lit","romanticism","Михаил Лермонтов","Михайло Лермонтов","Mikhail Lermontov"),C("lit","romanticism","Эдгар По","Едгар По","Edgar Allan Poe"),C("lit","romanticism","Мэри Шелли","Мері Шеллі","Mary Shelley"),
  C("lit","romanticism","Генрих Гейне","Генріх Гейне","Heinrich Heine"),C("lit","romanticism","Адам Мицкевич","Адам Міцкевич","Adam Mickiewicz"),
  C("lit","realism","Оноре де Бальзак","Оноре де Бальзак","Honoré de Balzac"),C("lit","realism","Гюстав Флобер","Ґюстав Флобер","Gustave Flaubert"),C("lit","realism","Иван Тургенев","Іван Тургенєв","Ivan Turgenev"),
  C("lit","realism","Марко Вовчок","Марко Вовчок","Marko Vovchok"),C("lit","realism","Панас Мирный","Панас Мирний","Panas Myrnyi"),C("lit","realism","Иван Нечуй-Левицкий","Іван Нечуй-Левицький","Ivan Nechui-Levytskyi"),
  C("lit","realism","Марк Твен","Марк Твен","Mark Twain"),
  C("lit","modernism","Ольга Кобылянская","Ольга Кобилянська","Olha Kobylianska"),C("lit","modernism","Василий Стефаник","Василь Стефаник","Vasyl Stefanyk"),C("lit","modernism","Павло Тычина","Павло Тичина","Pavlo Tychyna"),
  C("lit","modernism","Николай Хвылевой","Микола Хвильовий","Mykola Khvylovy"),C("lit","modernism","Валерьян Пидмогильный","Валер’ян Підмогильний","Valerian Pidmohylny"),C("lit","modernism","Марсель Пруст","Марсель Пруст","Marcel Proust"),
  C("lit","modernism","Джеймс Джойс","Джеймс Джойс","James Joyce"),C("lit","modernism","Марина Цветаева","Марина Цвєтаєва","Marina Tsvetaeva"),C("lit","modernism","Джордж Оруэлл","Джордж Орвелл","George Orwell"),
  C("lit","acmeism","Осип Мандельштам","Осип Мандельштам","Osip Mandelstam"),C("lit","acmeism","Николай Гумилёв","Микола Гумільов","Nikolay Gumilyov"),
  C("lit","avantgarde","Михайль Семенко","Михайль Семенко","Mykhail Semenko"),C("lit","magicrealism","Хорхе Луис Борхес","Хорхе Луїс Борхес","Jorge Luis Borges"),
  C("lit","contemporary","Василь Стус","Василь Стус","Vasyl Stus"),C("lit","contemporary","Оксана Забужко","Оксана Забужко","Oksana Zabuzhko"),C("lit","contemporary","Сергей Жадан","Сергій Жадан","Serhiy Zhadan"),
  C("lit","contemporary","Харуки Мураками","Харукі Муракамі","Haruki Murakami"),
  /* музыка — расширение */
  C("music","baroque","Клаудио Монтеверди","Клаудіо Монтеверді","Claudio Monteverdi"),C("music","baroque","Генри Пёрселл","Генрі Перселл","Henry Purcell"),C("music","baroque","Жан-Филипп Рамо","Жан-Філіп Рамо","Jean-Philippe Rameau"),
  C("music","classicism","Максим Березовский","Максим Березовський","Maksym Berezovsky"),C("music","classicism","Дмитрий Бортнянский","Дмитро Бортнянський","Dmytro Bortniansky"),C("music","classicism","Артемий Ведель","Артемій Ведель","Artemy Vedel"),
  C("music","romanticism","Роберт Шуман","Роберт Шуман","Robert Schumann"),C("music","romanticism","Феликс Мендельсон","Фелікс Мендельсон","Felix Mendelssohn"),C("music","romanticism","Иоганнес Брамс","Йоганнес Брамс","Johannes Brahms"),
  C("music","romanticism","Эдвард Григ","Едвард Гріг","Edvard Grieg"),C("music","romanticism","Антонин Дворжак","Антонін Дворжак","Antonín Dvořák"),C("music","romanticism","Михаил Глинка","Михайло Глінка","Mikhail Glinka"),
  C("music","romanticism","Модест Мусоргский","Модест Мусоргський","Modest Mussorgsky"),C("music","romanticism","Николай Римский-Корсаков","Микола Римський-Корсаков","Nikolai Rimsky-Korsakov"),
  C("music","romanticism","Джакомо Пуччини","Джакомо Пуччіні","Giacomo Puccini"),C("music","romanticism","Густав Малер","Густав Малер","Gustav Mahler"),
  C("music","impressionism","Морис Равель","Моріс Равель","Maurice Ravel"),C("music","impressionism","Эрик Сати","Ерік Саті","Erik Satie"),
  C("music","modernism","Николай Леонтович","Микола Леонтович","Mykola Leontovych"),C("music","modernism","Борис Лятошинский","Борис Лятошинський","Borys Lyatoshynsky"),
  C("music","modernism","Дмитрий Шостакович","Дмитро Шостакович","Dmitri Shostakovich"),C("music","modernism","Джордж Гершвин","Джордж Ґершвін","George Gershwin"),C("music","modernism","Арнольд Шёнберг","Арнольд Шенберг","Arnold Schoenberg"),
  C("music","contemporary","Евгений Станкович","Євген Станкович","Yevhen Stankovych"),C("music","contemporary","Арво Пярт","Арво Пярт","Arvo Pärt"),C("music","contemporary","Филип Гласс","Філіп Ґласс","Philip Glass")
];
/* направления (жанры) для фильтров; у восьми есть готовые статьи в TERMS */
const GENRES={
  renaissance:{ru:"Возрождение",uk:"Відродження",en:"Renaissance"},classicism:{ru:"Классицизм",uk:"Класицизм",en:"Classicism"},
  artnouveau:{ru:"Модерн",uk:"Модерн",en:"Art Nouveau"},expressionism:{ru:"Экспрессионизм",uk:"Експресіонізм",en:"Expressionism"},
  avantgarde:{ru:"Авангард",uk:"Авангард",en:"Avant-garde"},surrealism:{ru:"Сюрреализм",uk:"Сюрреалізм",en:"Surrealism"},
  popart:{ru:"Поп-арт",uk:"Поп-арт",en:"Pop art"},naive:{ru:"Наивное искусство",uk:"Наївне мистецтво",en:"Naïve art"},
  modernism:{ru:"Модернизм",uk:"Модернізм",en:"Modernism"},antiquity:{ru:"Античность",uk:"Античність",en:"Antiquity"},contemporary:{ru:"Современность",uk:"Сучасність",en:"Contemporary"}
};
const GENRE_ORDER=["antiquity","renaissance","baroque","ukiyoe","classicism","romanticism","realism","impressionism","postimpressionism","artnouveau","acmeism","expressionism","avantgarde","modernism","surrealism","magicrealism","naive","popart","contemporary"];
const genreName=k=>TERMS[k]?.[LANG]?.name||GENRES[k]?.[LANG]||S.terms?.[k]?.[LANG]?.name||"";
const sortGenres=keys=>[...new Set(keys)].filter(Boolean).sort((a,b)=>{const x=GENRE_ORDER.indexOf(a),y=GENRE_ORDER.indexOf(b);return (x<0?99:x)-(y<0?99:y)});
const norm=x=>slug(x).replace(/ё/g,"е");
function findCatalog(q){q=norm(q);if(!q)return null;return CATALOG.find(c=>[c.ru,c.uk,c.en].some(n=>norm(n)===q||n.toLowerCase().split(/\s+/).some(w=>norm(w)===q)))||null}


