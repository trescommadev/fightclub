
/* =========================================================
   SPLASH
   ========================================================= */
const SPLASH_TEMPLATE = document.getElementById("splash").outerHTML;
/* Tap the FIGHTCLUB logo to replay the intro */
document.getElementById("logo").addEventListener("click", () => {
  if (document.getElementById("splash")) return;
  document.querySelector(".phone").insertAdjacentHTML("afterbegin", SPLASH_TEMPLATE);
  playSplash(true);
});
playSplash(false);
function playSplash(replay){
  const sp = $("#splash"), flash = $("#spFlash");
  const TEXT = "Tinder for folk der gerne vil slås";
  const timers = [];
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  function sparks(n, spread){
    for (let i = 0; i < n; i++) {
      const s = document.createElement("i"); s.className = "spark";
      const a = Math.random() * Math.PI * 2, d = spread * (.4 + Math.random() * .8);
      s.style.setProperty("--x", Math.cos(a) * d + "px"); s.style.setProperty("--y", Math.sin(a) * d + "px");
      s.style.setProperty("--r", (a * 180 / Math.PI + 90) + "deg"); s.style.setProperty("--d", (.45 + Math.random() * .5) + "s");
      sp.appendChild(s); setTimeout(() => s.remove(), 1100);
    }
  }
  function impact(power){
    sp.classList.remove("shake"); void sp.offsetWidth; sp.classList.add("shake");
    flash.classList.remove("go"); void flash.offsetWidth; flash.classList.add("go");
    const r = document.createElement("div"); r.className = "ring"; sp.appendChild(r); setTimeout(() => r.remove(), 700);
    sparks(power, 260);
    if (navigator.vibrate) navigator.vibrate(40);
  }
  // floating embers
  for (let i = 0; i < 26; i++) {
    const e = document.createElement("i"); e.className = "ember";
    e.style.left = Math.random() * 100 + "%";
    e.style.setProperty("--x", (Math.random() * 120 - 60) + "px");
    e.style.setProperty("--d", (3 + Math.random() * 4) + "s");
    e.style.animationDelay = (1 + Math.random() * 4) + "s";
    if (Math.random() < .3) { e.style.width = e.style.height = "6px"; }
    sp.appendChild(e);
  }
  at(1180, () => impact(26));             // FIGHT lands
  at(1580, () => impact(40));             // CLUB. lands
  at(2060, () => { sparks(18, 160); });   // gloves touch
  // typewriter
  let i = 0; const out = $("#spText");
  function type(){
    if (i > TEXT.length) { $("#spEnter").classList.add("on"); return; }
    out.textContent = TEXT.slice(0, i++);
    const ch = TEXT[i - 2];
    at(ch === " " ? 120 : 45 + Math.random() * 70, type);
  }
  at(2300, type);
  // occasional glitch on the title
  const glitchLoop = setInterval(() => { sp.animate([{filter:"none"},{filter:"hue-rotate(40deg) contrast(1.6)",transform:"translateX(3px)"},{filter:"none"}],{duration:140}); }, 2600);
  function enter(){
    if (sp.classList.contains("out")) return;
    timers.forEach(clearTimeout); clearInterval(glitchLoop);
    out.textContent = TEXT; impact(50);
    sp.classList.add("out"); setTimeout(() => sp.remove(), 560);
  }
  sp.addEventListener("click", enter);
  document.addEventListener("keydown", function k(e){ if (document.getElementById("splash")) { e.stopImmediatePropagation(); enter(); } else document.removeEventListener("keydown", k, true); }, true);
}

