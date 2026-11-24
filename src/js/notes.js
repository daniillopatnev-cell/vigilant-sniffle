/* ---------- размер поля заметок ---------- */
const NOTE_SIZES=[140,220,320,440];
let noteH=(()=>{try{const v=+localStorage.getItem("folio-notes-h");if(v>=120&&v<=440)return v}catch{}return 220})();
function setNoteH(h){
  noteH=Math.round(Math.max(120,Math.min(440,h)));
  try{localStorage.setItem("folio-notes-h",String(noteH))}catch{}
  const ta=document.querySelector("textarea.notes"); if(ta) ta.style.height=noteH+"px";
  const [minus,plus]=document.querySelectorAll(".sizer button");
  if(minus) minus.disabled=noteH<=NOTE_SIZES[0];
  if(plus) plus.disabled=noteH>=NOTE_SIZES[NOTE_SIZES.length-1];
}
function stepNoteH(d){
  const next=d>0?NOTE_SIZES.find(v=>v>noteH+4):[...NOTE_SIZES].reverse().find(v=>v<noteH-4);
  if(next) setNoteH(next);
}
let noteDrag=false;
document.addEventListener("pointerdown",e=>{noteDrag=!!e.target.closest?.("textarea.notes")});
document.addEventListener("pointerup",()=>{
  if(!noteDrag) return; noteDrag=false;
  const ta=document.querySelector("textarea.notes");
  if(ta&&Math.abs(ta.offsetHeight-noteH)>4) setNoteH(ta.offsetHeight);
});

