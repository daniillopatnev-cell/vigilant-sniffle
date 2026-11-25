/* Настоящие записи для фрагментов (ключ "композитор:номер", как в TRACKS).
   Файл создаёт tools/fetch_audio.py: он скачивает свободные записи с Wikimedia Commons
   (общественное достояние, CC0, CC BY, CC BY-SA) в папку audio/ и записывает сюда длительность,
   исполнителя и лицензию. Если записи нет или она не загрузилась, играет синтезатор по нотам. */
const RECORDINGS={
 "bach:0": {
  "src": "./audio/bach-0.mp3",
  "dur": 163.0,
  "performer": "Kimiko Ishizaka",
  "license": "CC0",
  "file": "Kimiko Ishizaka - Bach - Well-Tempered Clavier, Book 1 - 01 Prelude No. 1 in C major, BWV 846.ogg"
 },
 "grieg:0": {
  "src": "./audio/grieg-0.mp3",
  "dur": 154.12,
  "performer": "Musopen Symphony",
  "license": "Public domain",
  "file": "Grieg - Peer Gynt Suite No. 1, Op. 46 - IV. In the Hall of the Mountain King (Musopen Symphony).flac"
 },
 "leontovych:0": {
  "src": "./audio/leontovych-0.mp3",
  "dur": 77.04,
  "performer": {
   "ru": "Хор Александра Кошица, 1922",
   "uk": "Хор Олександра Кошиця, 1922",
   "en": "Oleksandr Koshyts Chorus, 1922"
  },
  "license": "Public domain",
  "file": "Shchedryk's \"Carol of the Bells\" (1922).oga",
  "t": {
   "ru": "«Щедрик» — историческая запись 1922 года",
   "uk": "«Щедрик» — історичний запис 1922 року",
   "en": "Shchedryk — historic 1922 recording"
  }
 },
 "tchaikovsky:0": {
  "src": "./audio/tchaikovsky-0.mp3",
  "dur": 240.04,
  "performer": "Ballet Française Symphony Orchestra",
  "license": "Public domain",
  "file": "Peter Ilyich Tchaikovsky- Swan Lake- Extract from Act 2.ogg",
  "t": {
   "ru": "«Лебединое озеро» — фрагмент второго акта",
   "uk": "«Лебедине озеро» — фрагмент другої дії",
   "en": "Swan Lake — extract from Act 2"
  }
 }
};
