<p align="center">
  <img src="img/brand/og.png" alt="Folio — культурний атлас" width="820">
</p>

<p align="center">
  <b>Культурний атлас: вивчай художників, письменників і композиторів — по одному.</b><br>
  Біографії, картини, справжні записи музики, нотатки, прогрес і кіт-помічник, що живе у стінці.<br>
  <sub>Автор — <a href="https://github.com/daniillopatnev-cell">Daniil Lopatnev</a></sub>
</p>

<p align="center">
  <a href="https://folio.folioatlas.workers.dev"><b>folio.folioatlas.workers.dev</b></a> ·
  <a href="#можливості">Можливості</a> ·
  <a href="#як-це-влаштовано">Як влаштовано</a> ·
  <a href="#запуск">Запуск</a> ·
  <a href="DEPLOY.md">Публікація</a> ·
  <a href="#in-english">English</a>
</p>

<p align="center">
  <img alt="мови" src="https://img.shields.io/badge/мови-UA%20·%20RU%20·%20EN-c8442b">
  <img alt="майстрів" src="https://img.shields.io/badge/майстрів-5%20300+-1b1814">
  <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-f38020">
  <img alt="без фреймворків" src="https://img.shields.io/badge/JS-без%20фреймворків-f1ebdf">
  <a href="LICENSE"><img alt="ліцензія MIT" src="https://img.shields.io/badge/код-MIT-3f7d5a"></a>
</p>

---

<p align="center">
  <img src="docs/screenshots/home.webp" alt="Головна: колекція, прогрес і порада ШІ" width="100%">
</p>

## Можливості

**Майстри з усього світу.** Понад 5 300 художників, письменників і композиторів — найвідоміші у світі та близько тисячі українських. Сторінку будь-якого майстра можна відкрити за секунду: біографія з Вікіпедії, головні твори, учителі, учні й нагороди з Wikidata — українською, російською та англійською. Пошук розуміє помилки й латиницю: `hokusay`, `кало`, `шевч`.

**Галереї картин.** Картини з Wikimedia Commons, свої копії для швидкості, повний екран зі збільшенням і гортанням. Роботи, що ще під авторським правом (як у Фріди Кало), показано рамками з посиланнями на музеї та Вікіпедію.

<p align="center"><img src="docs/screenshots/gallery.webp" alt="Галерея картин Моне" width="100%"></p>

**Справжня музика.** Записи з вільними ліцензіями з Wikimedia Commons — у понад 200 композиторів, а в списку творів кнопка «▶» грає саме цей твір: «Бранденбурзькі концерти», «Страсті за Матвієм», Дев’яту симфонію Дворжака. Міні-плеер не зупиняється при переходах між сторінками.

<p align="center"><img src="docs/screenshots/music.webp" alt="Записи творів Баха" width="100%"></p>

**Нотатки на корковій дошці.** Кожна думка — окремий стікер на скотчі: заголовок, текст, колір паперу. Відповіді ШІ можна приколоти одним натиском. Окремий розділ збирає нотатки з усіх майстрів із фільтром за мистецтвом.

<p align="center"><img src="docs/screenshots/notes.webp" alt="Нотатки на корковій дошці" width="100%"></p>

**Кіт Мурко.** Рудий кіт визирає з правої стінки екрана, кліпає й стежить очима за курсором. Натиснеш — вилазить і сідає на віконце чату: можна запитати будь-що, навіть не про мистецтво. Коли картинки допомагають (наприклад, «чим імпресіонізм відрізняється від реалізму?»), він вставляє приклади картин просто у відповідь.

<p align="center"><img src="docs/screenshots/cat.webp" alt="Кіт Мурко пояснює різницю між реалізмом та імпресіонізмом" width="100%"></p>

**І ще:**
- акаунт із синхронізацією колекції, прогресу, нотаток і чатів між пристроями;
- шкала вивчення, що наповнюється кольором і зеленіє на 100 %;
- ШІ-чат на сторінці кожного майстра, «ще факти», порада, кого вивчити далі;
- бібліотека найвідоміших віршів і уривків із суспільного надбання;
- світла й темна тема, телефон і комп’ютер, встановлення як застосунку (PWA), робота без інтернету;
- 16 000 статичних сторінок для пошукових систем з картою сайту та hreflang;
- доступність: контраст за WCAG AA, навігація з клавіатури, заголовки й підписи для зчитувачів екрана.

<p align="center">
  <img src="docs/screenshots/phone-home.webp" alt="Головна на телефоні, темна тема" width="260">
  &nbsp;&nbsp;
  <img src="docs/screenshots/phone-dark.webp" alt="Сторінка Хокусая на телефоні" width="260">
</p>

## Як це влаштовано

```mermaid
flowchart LR
  subgraph sources["Джерела"]
    WD[("Wikidata")]
    WP[("Вікіпедія")]
    WC[("Wikimedia Commons")]
  end
  subgraph build["Збірка (tools/, GitHub Actions)"]
    PB["prebuild.mjs<br/>сторінки майстрів"]
    MD["fetch_media.py<br/>портрети й картини"]
    MU["fetch_music.py<br/>записи"]
    TR["translate.py<br/>переклад підписів"]
    SEO["seo.mjs<br/>сторінки для Google"]
  end
  subgraph cf["Cloudflare"]
    W["Worker<br/>server/worker.js"]
    D1[("D1: акаунти,<br/>колекції, кеш")]
    AI["Workers AI / Claude"]
    A["Статичні файли<br/>dist/site"]
  end
  WD --> PB & MU
  WP --> PB
  WC --> MD & MU
  PB --> SEO
  PB & MD & MU & TR & SEO --> A
  A --> B["Браузер"]
  W <--> D1
  W <--> AI
  B <--> W
```

- **Фронтенд** — один файл без фреймворків: `src/` (шаблон, стилі, модулі JS) збирається в `index.html` командою `npm run build`.
- **Сервер** — Cloudflare Worker (`server/worker.js`): акаунти (пароль розтягується в браузері PBKDF2, на сервері — лише відбиток), синхронізація колекції, спільний кеш сторінок майстрів, ШІ з денними лімітами, обмеження частоти запитів.
- **ШІ** — Claude, якщо задано ключ, інакше безкоштовний Workers AI від Cloudflare.
- **Дані** — сторінки 5 300 майстрів зібрані заздалегідь (`data/pages`), картини й портрети — у компактних пакетах (`media/`), записи — посилання на Commons (`data/music*`).
- **Версія для claude.ai** — той самий код (`dist/folio.artifact.html`): там ШІ та сховище дає сам claude.ai.

### Структура

| Папка | Що всередині |
|---|---|
| `src/` | сторінка: `index.html`, `js/`, `styles/`, `data/` (вбудовані майстри, терміни, бібліотека), `lib/` (спільний із сервером код), `brand/`, `seo/` |
| `server/` | Cloudflare Worker і міграції бази D1 |
| `tools/` | збірка сайту, локальний сервер, збирачі даних із Wikidata, Вікіпедії та Commons |
| `data/` | світова база майстрів, готові сторінки, записи, переклади |
| `media/`, `img/`, `audio/` | пакети картин і портретів, бренд та іконки, записи вбудованих композиторів |
| `.github/workflows/` | публікація на Cloudflare, переклад підписів, збір картин і записів |

## Запуск

Потрібен [Node.js](https://nodejs.org) 22+.

```bash
npm install
```

```bash
npm run dev
```

Відкрий http://localhost:5173 — сторінка збирається з `src/` при кожному оновленні. Повний сайт із сервером, акаунтами й базою на своєму комп’ютері:

```bash
npm run server
```

| Команда | Що робить |
|---|---|
| `npm run build` | зібрати `index.html` і версію для claude.ai |
| `npm run site` | зібрати сайт для Cloudflare (`dist/site`) разом зі сторінками для пошуковиків |
| `npm run deploy` | зібрати й опублікувати на Cloudflare |
| `npm run pages` | перезібрати сторінки майстрів із Wikidata та Вікіпедії |

Як опублікувати власну копію (Cloudflare, база, ШІ, домен, Google) — покроково в [DEPLOY.md](DEPLOY.md). Після першого налаштування сайт публікується сам із кожним комітом у `main`.

## Автор

**Daniil Lopatnev** — [@daniillopatnev-cell](https://github.com/daniillopatnev-cell). Ідея, дизайн і розвиток Folio.

Пропозиції та помилки — в [Issues](https://github.com/daniillopatnev-cell/vigilant-sniffle/issues).

## Дані та ліцензії

- **Код** — [MIT](LICENSE), © 2026 Daniil Lopatnev.
- **Біографії** — Вікіпедія, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); на кожній сторінці є посилання на статтю.
- **Факти, твори, імена** — Wikidata, [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- **Картини, портрети, записи** — Wikimedia Commons, лише суспільне надбання, CC0, CC BY та CC BY-SA; ліцензія й автор показані біля кожного запису та в повноекранному перегляді картини. Деталі — у [CREDITS.md](CREDITS.md).
- Твори, що ще під авторським правом, не показуються — лише посилання на музеї та статті.

## In English

**Folio** is a cultural atlas for learning about painters, writers and composers one at a time. It covers 5,300+ masters in Ukrainian, Russian and English, with biographies from Wikipedia, works and facts from Wikidata, paintings and freely licensed recordings from Wikimedia Commons. You also get a cork-board for notes, accounts with sync, an AI chat and Murko the cat, who peeks out of the wall and answers anything, illustrating with real paintings.

It's a framework-free single-page app built from `src/`, a Cloudflare Worker with D1 for accounts and caching, and Workers AI or Claude for the assistant. Run `npm install && npm run dev`, or see [DEPLOY.md](DEPLOY.md) to publish your own copy. Created by **Daniil Lopatnev** ([@daniillopatnev-cell](https://github.com/daniillopatnev-cell)). Code is MIT; content keeps its original licences (Wikipedia CC BY-SA, Wikidata CC0, Commons per file).
