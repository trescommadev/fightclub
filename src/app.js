/* =========================================================
   DATA
   ========================================================= */
const CLASSES = [
  { name: "Flyweight",         short: "FLY",      max: 51,  range: "–51 kg" },
  { name: "Bantamweight",      short: "BANTAM",   max: 54,  range: "51–54 kg" },
  { name: "Featherweight",     short: "FEATHER",  max: 57,  range: "54–57 kg" },
  { name: "Lightweight",       short: "LIGHT",    max: 60,  range: "57–60 kg" },
  { name: "Welterweight",      short: "WELTER",   max: 67,  range: "60–67 kg" },
  { name: "Middleweight",      short: "MIDDLE",   max: 75,  range: "67–75 kg" },
  { name: "Light Heavyweight", short: "L. HEAVY", max: 80,  range: "75–80 kg" },
  { name: "Cruiserweight",     short: "CRUISER",  max: 90,  range: "80–90 kg" },
  { name: "Heavyweight",       short: "HEAVY",    max: 999, range: "90+ kg" },
];
const classFor = kg => CLASSES.findIndex(c => kg <= c.max);

/* Photos load from the Females/ and Males/ folders next to this file. wc = index in CLASSES */
const ROSTER = [
  { id:"julia",    nick:"The Jab",           name:"Julia",    img:"Females/Julia.png",    wc:1 },
  { id:"rafaela",  nick:"Red Fury",          name:"Rafaela",  img:"Females/Rafaela.jpg",  wc:2 },
  { id:"anna",     nick:"Rookie Riot",       name:"Anna",     img:"Females/anna.jpg",     wc:3 },
  { id:"emma",     nick:"Lefty Lightning",   name:"Emma",     img:"Females/emma.jpg",     wc:2 },
  { id:"isabella", nick:"The Counter",       name:"Isabella", img:"Females/isabella.jpg", wc:3 },
  { id:"katrine",  nick:"Queen of Pain",     name:"Katrine",  img:"Females/katrine.jpg",  wc:4 },
  { id:"luna",     nick:"Lunatic",           name:"Luna",     img:"Females/luna.jpg",     wc:1 },
  { id:"maine",    nick:"Ghost Feet",        name:"Maine",    img:"Females/maine.jpg",    wc:2 },
  { id:"maria",    nick:"Baby Face",         name:"Maria",    img:"Females/maria.jpg",    wc:0 },
  { id:"sarah",    nick:"Long Arm Law",      name:"Sarah",    img:"Females/sarah.png",    wc:3 },
  { id:"simone",   nick:"No Reverse",        name:"Simone",   img:"Females/simone.jpg",   wc:4 },
  { id:"sofia",    nick:"Wall-in-Training",  name:"Sofia",    img:"Females/sofia.jpg",    wc:2 },
  { id:"stella",   nick:"Star Killer",       name:"Stella",   img:"Females/stella.jpg",   wc:3 },
  { id:"xenia",    nick:"Xtra Rounds",       name:"Xenia",    img:"Females/xenia.jpg",    wc:4 },
  { id:"alex",     nick:"Body Bag",          name:"Alex",     img:"Males/alex.jpg",       wc:5 },
  { id:"august",   nick:"The Tower",         name:"August",   img:"Males/august.jpg",     wc:6 },
  { id:"ayman",    nick:"Iron Ayman",        name:"Ayman",    img:"Males/ayman.jpg",      wc:4 },
  { id:"daniel",   nick:"Gentle Giant",      name:"Daniel",   img:"Males/daniel.png",     wc:7 },
  { id:"dennis",   nick:"The Menace",        name:"Dennis",   img:"Males/dennis.jpg",     wc:5 },
  { id:"gustaf",   nick:"Thor's Hammer",     name:"Gustaf",   img:"Males/gustaf.jpg",     wc:8 },
  { id:"ingmario", nick:"Forward Only",      name:"Ingmario", img:"Males/ingmario.jpg",   wc:6 },
  { id:"jakob",    nick:"Fresh Meat",        name:"Jakob",    img:"Males/jakob.jpg",      wc:4 },
  { id:"joachim",  nick:"Old School",        name:"Joachim",  img:"Males/joachim.jpg",    wc:7 },
  { id:"mads",     nick:"Mad Dog",           name:"Mads",     img:"Males/mads.png",       wc:6 },
  { id:"patrick",  nick:"The Professor",     name:"Patrick",  img:"Males/patrick.jpeg",   wc:5 },
  { id:"pries",    nick:"The Fridge",        name:"Pries",    img:"Males/pries.jpg",      wc:8 },
  { id:"soren",    nick:"Ice Viking",        name:"Søren",    img:"Males/søren.jpg",      wc:5 },
  { id:"viktor",   nick:"Liver King",        name:"Viktor",   img:"Males/viktor.jpg",     wc:6 },
];


const SPOTS = [
  { name: "Fælledparken",           lat: 55.7002, lng: 12.5717 },
  { name: "Islands Brygge",         lat: 55.6655, lng: 12.5776 },
  { name: "Superkilen",             lat: 55.7008, lng: 12.5418 },
  { name: "Kødbyen",                lat: 55.6684, lng: 12.5605 },
  { name: "Nørrebroparken",         lat: 55.6979, lng: 12.5432 },
  { name: "Christianshavns Vold",   lat: 55.6698, lng: 12.5964 },
  { name: "Enghaveparken",          lat: 55.6683, lng: 12.5419 },
  { name: "Refshaleøen",            lat: 55.6935, lng: 12.6110 },
];

/* =========================================================
   STATE (persists in this browser)
   ========================================================= */
const KEY = "fightclub-proto-v3";
const fresh = () => ({ me: null, swiped: {}, fights: [] });
let S = load() || fresh();
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){ toast("Couldn't save. Your photo may be too big."); } }
function load(){ try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }

const $ = s => document.querySelector(s);
const src = p => p.startsWith("data:") ? p : encodeURI(p);
const byId = id => id === "me" ? S.me : ROSTER.find(r => r.id === id) || (S.guests || {})[id];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));
function hash(str){ let h = 2166136261; for (const c of String(str)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
/* About 2 in 3 swipe right on you. */
const likesBack = id => hash(id + "→" + (S.me?.name || "")) % 3 !== 0;

/* =========================================================
   POSTER treatment (cards)
   ========================================================= */
const PALETTES = ["ember", "crimson", "steel"];
const palette = r => r.id === "me" ? "crimson" : r.guest ? "crimson" : PALETTES[Math.max(0, ROSTER.indexOf(r)) % 3];
function poster(r, small, typing){
  const n = esc(r.name || "YOU").toUpperCase();
  const fit = small ? Math.min(42, 210 / n.length) : Math.min(110, 470 / Math.max(n.length, 3));
  const rnd = i => (hash(r.id + i) % 1000) / 1000;
  const streaks = small ? "" : [0,1,2,3,4,5,6].map(i =>
    `<i style="left:${Math.round(rnd(i)*90)}%;top:${Math.round(30 + rnd(i+9)*55)}%;width:${Math.round(30 + rnd(i+20)*90)}px"></i>`).join("");
  const sig = typing !== undefined ? `<span class="aka-lbl">AKA</span> <span class="tw">${esc(typing)}</span><span class="cur"></span>` : esc(r.nick || "");
  return `<div class="poster pal-${palette(r)}${small ? " small" : ""}" style="--nsize:${fit}px">
    <div class="stars"></div><div class="streaks">${streaks}</div>
    ${r.img ? `<img class="ph" src="${src(r.img)}" alt="${esc(r.name)}" draggable="false">` : ""}
    <div class="lines"></div><div class="vignette"></div>
    <div class="neon">${n}</div><div class="sig">${sig}</div>
  </div>`;
}

/* =========================================================
   CAMERA helpers
   ========================================================= */
let stream = null;
async function startCam(video, hint){
  hint.hidden = false; hint.textContent = "Starting camera…";
  try {
    /* Front (selfie) camera only: your fight face is always taken live. */
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: "user" }, width: 960, height: 1280 }, audio: false })
      .catch(e => e.name === "OverconstrainedError"            // laptops don't label their webcam as "user": it's still the front camera
        ? navigator.mediaDevices.getUserMedia({ video: { width: 960, height: 1280 }, audio: false }) : Promise.reject(e));
    video.srcObject = stream; hint.hidden = true; if ($("#camRetry")) $("#camRetry").hidden = true; return true;
  } catch (e) {
    hint.textContent = e.name === "NotAllowedError"
      ? "FightClub needs your front camera. Allow camera access in your browser settings, then try again."
      : "Couldn't start the front camera. Make sure no other app is using it, then try again.";
    if ($("#camRetry") && video.id === "camVideo") $("#camRetry").hidden = false;
    return false;
  }
}
function stopCam(){ if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
function snap(video){
  const vw = video.videoWidth, vh = video.videoHeight; if (!vw || !vh) return null;
  const W = 600, H = 800, scale = Math.max(W / vw, H / vh);              // portrait 3:4, like the boxer cards
  const sw = W / scale, sh = H / scale;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"); g.translate(W, 0); g.scale(-1, 1);          // keep the mirrored selfie you saw
  g.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, W, H);
  return c.toDataURL("image/jpeg", .82);
}

/* =========================================================
   ONBOARDING
   ========================================================= */
const STEPS = ["name", "password", "photo", "gender", "weight"];
let step = 0;
const draft = { id: "me", name: "", img: "", gender: "", kg: 72, wc: 5, nick: "", pw: "" };

function startOnboarding(){
  if (isOver()) return selfDestruct();
  if (memberCount() >= MAX_MEMBERS) return clubFull();
  $("#spotNo").textContent = `YOU'RE TAKING SPOT #${memberCount() + 1} OF ${MAX_MEMBERS}`;
  $("#ob").hidden = false; $("#topbar").hidden = true; $("#nav").hidden = true;
  $("#obProg").innerHTML = STEPS.map(() => "<i></i>").join("");
  goStep(0);
}
function goStep(i){
  step = Math.max(0, Math.min(STEPS.length - 1, i));
  document.querySelectorAll(".step").forEach(s => s.classList.toggle("on", s.dataset.step === STEPS[step]));
  [...$("#obProg").children].forEach((d, j) => d.classList.toggle("on", j <= step));
  $("#obBack").style.visibility = step ? "visible" : "hidden";
  if (STEPS[step] === "photo" && !draft.img) startCam($("#camVideo"), $("#camHint")); else stopCam();
  if (STEPS[step] === "name") setTimeout(() => $("#inName").focus(), 50);
  if (STEPS[step] === "password") setTimeout(() => $("#inPw").focus(), 50);
  if (STEPS[step] === "weight") setKg(draft.kg);
}
$("#obBack").onclick = () => goStep(step - 1);
document.querySelectorAll("[data-next]").forEach(b => b.onclick = () => goStep(step + 1));

/* Step 1: your name and your AKA together */
function nameStepOk(){ const ok = !!(draft.name && draft.nick); document.querySelector('[data-step="name"] [data-next]').disabled = !ok; return ok; }
$("#inName").oninput = e => { draft.name = e.target.value.trim(); nameStepOk(); };
$("#inAka").oninput = e => { draft.nick = e.target.value.trim(); nameStepOk(); };
$("#inAka").onkeydown = e => { if (e.key === "Enter" && nameStepOk()) goStep(step + 1); };
/* Prototype only: the password is hashed and kept in this browser, so it works on this device only. */
async function pwHash(pw){
  if (window.crypto?.subtle) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("fightclub:" + pw)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
  return "fnv" + hash("fightclub:" + pw);
}
$("#inPw").oninput = e => { e.target.closest(".step").querySelector("[data-next]").disabled = e.target.value.length < 4; };
$("#inPw").onkeydown = e => { if (e.key === "Enter" && e.target.value.length >= 4) goStep(step + 1); };
$("#inName").onkeydown = e => { if (e.key === "Enter") $("#inAka").focus(); };

function setShot(dataUrl){
  draft.img = dataUrl; stopCam();
  $("#camShot").src = dataUrl; $("#camVideo").hidden = true; $("#camHint").hidden = true;
  $("#camPoster").innerHTML = poster(draft); $("#camPoster").hidden = false;   // your boxer poster, with your AKA on it
  $("#retake").hidden = false; $("#shutter").style.visibility = "hidden";
  document.querySelector('[data-step="photo"] [data-next]').disabled = false;
}
$("#shutter").onclick = () => { const d = snap($("#camVideo")); if (d) setShot(d); };
$("#retake").onclick = () => {
  draft.img = ""; $("#camShot").hidden = true; $("#camPoster").hidden = true; $("#camVideo").hidden = false; $("#retake").hidden = true; $("#shutter").style.visibility = "visible";
  document.querySelector('[data-step="photo"] [data-next]').disabled = true; startCam($("#camVideo"), $("#camHint"));
};
$("#camRetry").onclick = () => startCam($("#camVideo"), $("#camHint"));

$("#genders").onclick = e => {
  const b = e.target.closest(".opt"); if (!b) return;
  draft.gender = b.dataset.g;
  document.querySelectorAll("#genders .opt").forEach(o => o.classList.toggle("sel", o === b));
  b.closest(".step").querySelector("[data-next]").disabled = false;
};

function paintRange(el){ el.style.setProperty("--p", ((el.value - el.min) / (el.max - el.min) * 100) + "%"); }
function setKg(kg){
  draft.kg = +kg; draft.wc = classFor(draft.kg);
  $("#kg").value = kg; paintRange($("#kg"));
  $("#kgNum").textContent = kg; $("#wcName").textContent = CLASSES[draft.wc].name.toUpperCase(); $("#wcRange").textContent = CLASSES[draft.wc].range;
}
$("#kg").oninput = e => setKg(e.target.value);

$("#obDone").onclick = async () => {
  draft.pw = await pwHash($("#inPw").value);
  S = { me: { ...draft }, swiped: {}, fights: [] }; save(); sessionStorage.setItem("fc-in", "1");
  $("#ob").hidden = true; paintLimits(); startApp();
  toast(`Welcome to the club, ${draft.nick}.`);
};


/* Show / hide password: an eye button inside every password field */
const EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.9M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18"/></svg>';
document.querySelectorAll('input[type="password"]').forEach(inp => {
  const wrap = document.createElement("span"); wrap.className = "pw-wrap";
  inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp);
  const b = document.createElement("button"); b.type = "button"; b.className = "pw-eye"; b.innerHTML = EYE;
  b.setAttribute("aria-label", "Show password"); wrap.appendChild(b);
  b.onmousedown = e => e.preventDefault();               // keep the keyboard open on phones
  b.onclick = () => {
    const show = inp.type === "password"; inp.type = show ? "text" : "password";
    b.innerHTML = show ? EYE_OFF : EYE; b.classList.toggle("on", show);
    b.setAttribute("aria-label", show ? "Hide password" : "Show password"); inp.focus();
  };
});
function hidePasswords(){ document.querySelectorAll(".pw-wrap input").forEach(i => i.type = "password"); document.querySelectorAll(".pw-eye").forEach(b => { b.innerHTML = EYE; b.classList.remove("on"); }); }

/* =========================================================
   APP SHELL
   ========================================================= */
function startApp(){
  migrate(); save();
  $("#topbar").hidden = false; $("#nav").hidden = false;
  renderDeck(); updateBadge(); paintFilterBtn(); show("vSwipe");
  setTimeout(showIncoming, 0);
  S.fights.forEach(f => {
    if (f.booked) { if (!f.calThem) scheduleTheirCal(f); }
    else if (f.prop && f.prop.by === "me") scheduleResponse(f);
    else scheduleTheirFirst(f);
  });
}
function show(view){
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("on", v.id === view));
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.tab === view));
  if (view === "vFights") renderFights();
  if (view === "vProfile") renderProfile();
  if (view === "vChat") renderChatList();
  if (view === "vChallenge") openChallenge();
  $("#fBtn").hidden = view !== "vSwipe";
}
document.querySelectorAll("nav button").forEach(b => b.onclick = () => show(b.dataset.tab));

/* =========================================================
   LIMITED EDITION: 100 members, and the whole club deletes itself on 1 January 2027 at 10:00
   ========================================================= */
const MAX_MEMBERS = 100;
const CLOSES = new Date(2027, 0, 1, 10, 0, 0).getTime();    // 1 January 2027, 10:00 local time
/* Prototype: the members are the boxers in this file plus you. A real launch counts sign-ups on the server. */
const memberCount = () => ROSTER.length + (S.me ? 1 : 0);
const isOver = () => Date.now() >= CLOSES;
const pad2 = n => String(n).padStart(2, "0");
function leftParts(){ const ms = Math.max(0, CLOSES - Date.now()); return { d: Math.floor(ms / 86400000), h: Math.floor(ms / 3600000) % 24, m: Math.floor(ms / 60000) % 60, s: Math.floor(ms / 1000) % 60 }; }
function leftText(){ const p = leftParts(); return `${pad2(p.d)}:${pad2(p.h)}:${pad2(p.m)}:${pad2(p.s)}`; }   // DD:HH:MM:SS
function selfDestruct(){
  /* Wipe everything this app stored: profile, photo, password, fights, chats. */
  try { localStorage.removeItem(KEY); localStorage.removeItem("fc-incoming"); sessionStorage.clear(); } catch {}
  S = fresh();
  document.querySelectorAll(".sheet.on").forEach(s => s.classList.remove("on")); $("#scrim").classList.remove("on");
  $("#endBody").innerHTML = `<div class="kicker">1 JANUARY 2027 · 10:00</div><h1>FIGHTCLUB<br><span>IS OVER.</span></h1>
    <p>The club has closed for good.<br>Every profile, photo, fight and chat has been deleted.</p><p>Thanks for stepping in. 🥊</p>`;
  $("#endScreen").hidden = false;
}
function clubFull(){
  $("#endBody").innerHTML = `<div class="kicker">LIMITED TO ${MAX_MEMBERS} BOXERS</div><h1>THE CLUB<br><span>IS FULL.</span></h1>
    <div class="count">${memberCount()}/${MAX_MEMBERS}</div><p>Every spot is taken. FightClub closes for good on 1 January 2027 at 10:00.</p>`;
  $("#endScreen").hidden = false;
}
function paintLimits(){
  const meta = document.getElementById("spMeta");
  if (meta) meta.textContent = `${Math.min(memberCount(), MAX_MEMBERS)}/${MAX_MEMBERS} SPOTS TAKEN · CLOSES 1.1.2027 10:00`;
  const c = $("#closes"); if (c) { c.textContent = "⏳ " + leftText(); c.classList.toggle("hot", CLOSES - Date.now() < 86400000); }
  if ($("#sheetEnd").classList.contains("on")) { const p = leftParts(); $("#endD").textContent = p.d; $("#endH").textContent = pad2(p.h); $("#endM").textContent = pad2(p.m); $("#endS").textContent = pad2(p.s); }
}
$("#closes").onclick = () => { openSheet("#sheetEnd"); paintLimits(); };
$("#endOk").onclick = closeSheets;
setInterval(() => { if (isOver()) { if ($("#endScreen").hidden || !/OVER/.test($("#endBody").textContent)) selfDestruct(); } else paintLimits(); }, 1000);
if (isOver()) selfDestruct(); else paintLimits();

/* =========================================================
   SWIPE
   ========================================================= */
const unseen = () => ROSTER.filter(r => !(r.id in S.swiped));
const queue = () => unseen().filter(r => S.want.g.includes(genderOf(r)) && (!S.want.wc.length || S.want.wc.includes(r.wc)));
function cardHTML(r, behind){
  const c = CLASSES[r.wc];
  return `<div class="card${behind ? " behind" : ""}" data-id="${r.id}">
    ${poster(r)}<div class="shade"></div>
    <div class="wc-band">${c.short}<small>${c.range}</small></div>
    <div class="stamp fight">FIGHT</div><div class="stamp duck">DUCK</div>
    <div class="info"><div class="name">${r.name.toUpperCase()}</div><div class="aka">a.k.a. “${r.nick}”</div></div>
  </div>`;
}
function measureDeck(){
  const d = $("#deck"); if (!d || !d.offsetHeight) return;
  document.documentElement.style.setProperty("--deckW", d.offsetWidth + "px");
  document.documentElement.style.setProperty("--deckH", d.offsetHeight + "px");
}
addEventListener("resize", () => requestAnimationFrame(measureDeck));
function renderDeck(){
  requestAnimationFrame(measureDeck);
  const q = queue(), deck = $("#deck");
  $("#actions").style.visibility = q.length ? "visible" : "hidden";
  if (!q.length && unseen().length) {
    deck.innerHTML = `<div class="empty"><h2>NOBODY<br>MATCHES.</h2><p>No one left in the gym fits your fight filters.</p>
      <button class="cta" style="width:auto;padding:14px 26px" onclick="openFilters()">Change filters</button></div>`;
    return;
  }
  if (!q.length) {
    deck.innerHTML = `<div class="empty"><h2>THAT'S THE<br>WHOLE GYM.</h2><p>You've seen everyone. Go set up your fights.</p>
      <button class="cta" style="width:auto;padding:14px 26px" onclick="show('vFights')">See my fights</button></div>`;
    return;
  }
  deck.innerHTML = (q[1] ? cardHTML(q[1], true) : "") + cardHTML(q[0], false);
  bindDrag(deck.lastElementChild);
}
function bindDrag(card){
  let x0 = 0, y0 = 0, dx = 0, dy = 0, dragging = false;
  const fight = card.querySelector(".stamp.fight"), duck = card.querySelector(".stamp.duck");
  card.addEventListener("pointerdown", e => { dragging = true; x0 = e.clientX; y0 = e.clientY; card.setPointerCapture(e.pointerId); card.style.transition = "none"; });
  card.addEventListener("pointermove", e => {
    if (!dragging) return; dx = e.clientX - x0; dy = e.clientY - y0;
    card.style.transform = `translate(${dx}px,${dy*.3}px) rotate(${dx/18}deg)`;
    fight.style.opacity = Math.max(0, Math.min(1, dx/100)); duck.style.opacity = Math.max(0, Math.min(1, -dx/100));
  });
  const end = () => {
    if (!dragging) return; dragging = false;
    if (Math.abs(dx) > 100) decide(dx > 0);
    else { card.style.transition = "transform .25s"; card.style.transform = ""; fight.style.opacity = duck.style.opacity = 0; }
    dx = dy = 0;
  };
  card.addEventListener("pointerup", end); card.addEventListener("pointercancel", end);
}
let busy = false;
function decide(right){
  const card = $("#deck .card:not(.behind)"); if (!card || busy) return;
  busy = true; const id = card.dataset.id;
  card.querySelector(right ? ".stamp.fight" : ".stamp.duck").style.opacity = 1;
  card.style.transition = "transform .35s ease-in";
  card.style.transform = `translate(${right ? 520 : -520}px,40px) rotate(${right ? 28 : -28}deg)`;
  S.swiped[id] = right ? "fight" : "duck";
  let match = null;
  if (right && likesBack(id)) { match = { id: "f" + Date.now(), opp: id, d: { when: null, place: null }, matchedAt: Date.now() }; S.fights.unshift(match); scheduleTheirFirst(match); }
  save();
  setTimeout(() => {
    busy = false; renderDeck(); updateBadge();
    if (match) { showMatch(match); notify(byId(id), "It's a fight! Agree on a time and a place.", true); }
    else if (right) toast(`Gloves sent to ${byId(id).name}. It's a fight if they swipe right too.`);
  }, 330);
}
$("#btnDuck").onclick = () => decide(false);
$("#btnFight").onclick = () => decide(true);

function showMatch(f){
  const me = S.me, them = byId(f.opp), m = $("#match");
  m.innerHTML = `<div class="kicker">YOU BOTH SAID FIGHT</div><h1>IT'S A<br>FIGHT!</h1>
    <div class="faceoff">
      <figure><div class="fo">${poster(me, true)}</div><figcaption>${esc(me.name).toUpperCase()}<small>“${esc(me.nick)}”</small></figcaption></figure>
      <div class="v">VS</div>
      <figure><div class="fo">${poster(them, true)}</div><figcaption>${them.name.toUpperCase()}<small>“${them.nick}”</small></figcaption></figure>
    </div>
    <p>I vil begge gerne slås. Nu skal I vælge tid og sted</p>
    <div class="btns"><button class="cta" id="mGo">Pick time and date</button><button class="ghost" id="mKeep">Keep swiping</button></div>`;
  m.classList.add("on");
  $("#mKeep").onclick = () => m.classList.remove("on");
  $("#mGo").onclick = () => { m.classList.remove("on"); filter = "all"; show("vFights"); };
}

/* =========================================================
   FIGHTS: posters you finish together
   ========================================================= */
let filter = "all";
$("#filters").onclick = e => { const b = e.target.closest("button"); if (!b) return; filter = b.dataset.f; renderFights(); };

const fmtPosterDate = t => { const d = new Date(t); return `${String(d.getDate()).padStart(2,"0")}.${String(d.getMonth()+1).padStart(2,"0")}.${String(d.getFullYear()).slice(2)}`; };
const fmtDay = t => new Date(t).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
const fmtTime = t => new Date(t).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

/* ---------- the fight-match flow, like a calendar invite ----------
   f.d     = your draft time/place (the slots on the poster)
   f.prop  = the proposal on the table: { when, place, by: "me" | "them" }
   f.booked = both accepted; f.when / f.place then hold the agreed time and place, and the chat opens. */
const isBooked = f => !!f.booked;
const needsMe = f => !f.booked && (!f.prop || f.prop.by === "them");
const sum = (when, place) => `${when ? fmtDay(when) + " · " + fmtTime(when) : "Date TBA · Time TBA"} · ${place ? esc(place.name) : "Place TBA"}`;
function migrate(){
  (S.fights || []).forEach(f => {
    if (f.d) return;
    f.d = { when: null, place: null };
    if (f.status === "accepted" && f.when && f.place) f.booked = true;
    else if (f.status === "pending" && f.when && f.place) { f.prop = { when: f.when, place: f.place, by: "me" }; f.d = { when: f.when, place: f.place }; f.rounds = 1; }
    else f.d = { when: f.when || null, place: f.place || null };
    if (f.booked && !f.chat) f.chat = [{ by: "sys", text: `You both agreed: ${sum(f.when, f.place)}. Say hi.`, t: Date.now() }];
  });
  S.challenges = S.challenges || []; S.guests = S.guests || {};
  S.want = S.want || { g: ["f", "m"], wc: [] };
}

function fightPoster(f, opp){
  const me = S.me, t = opp || byId(f.opp);
  const a = esc(me.name).toUpperCase(), b = esc(t.name).toUpperCase();
  const booked = isBooked(f), chal = f.kind === "challenge";
  const lights = Array.from({ length: 9 }, () => "<i></i>").join("");
  /* Poster billing: FIGHTCLUB PRESENTS / A VS B / date · time · place */
  const head = `<div class="pres">FIGHTCLUB PRESENTS</div>
       <div class="vs-line" style="font-size:${Math.min(46, Math.round(470 / Math.max(a.length + b.length + 4, 8)))}px">${a} <i>VS</i> ${b}</div>`;
  const slots = `<div class="slots">
         ${f.d.when ? `<button class="slot filled" data-act="time"><small>DATE</small>${fmtPosterDate(f.d.when)} · ${fmtTime(f.d.when)}</button>` : `<button class="slot" data-act="time">＋ Add time</button>`}
         ${f.d.place ? `<button class="slot filled" data-act="place"><small>PLACE</small>${esc(f.d.place.name).toUpperCase()}</button>` : `<button class="slot" data-act="place">＋ Add place</button>`}
       </div>`;
  const bill = booked ? `${head}<div class="details">🔒 ${sum(f.when, f.place)}</div>`
    : f.prop ? `${head}<div class="details">${f.prop.by === "me" ? "Your proposal" : esc(t.name) + "'s proposal"}: ${sum(f.prop.when, f.prop.place)}</div>`
    : `${head}<div class="details">${sum(f.d.when, f.d.place)}</div>${slots}`;
  const corner = booked ? `<span class="tag booked">BOOKED</span>`
    : chal ? `<span class="tag tba">${f.sentAt ? "CHALLENGE SENT" : "OPEN CHALLENGE"}</span>`
    : `<span class="tag tba">TBA</span>`;
  const right = t.img ? `<div class="fighter r"><img src="${src(t.img)}" alt="" style="filter:url(#fx-${palette(t)}) contrast(1.1)"></div>`
    : `<div class="fighter r empty"><div class="who"><b>?</b><small>${chal ? "YOUR FRIEND" : esc(t.nick || "").toUpperCase()}</small></div></div>`;
  return `<div class="fp">
    <div class="crowd"></div><div class="lights">${lights}</div>
    ${corner}
    <div class="fighter l"><img src="${src(me.img)}" alt="" style="filter:url(#fx-${palette(me)}) contrast(1.1)"></div>
    ${right}
    <svg class="bolt" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="60,0 49,40 57,38 41,100" vector-effect="non-scaling-stroke"/></svg>
    <div class="burst"><b>VS</b></div>
    <div class="arena"></div>
    <div class="bill">${bill}</div>
  </div>`;
}

/* Under each poster: what happens next */
function footFor(f){
  const t = byId(f.opp), n = esc(t.name);
  if (f.booked) return `<div class="bout-foot"><div class="status ok">✓ You both accepted. It's on.</div>${calLine(f)}
      <div class="resp two"><button class="cta cal${f.calMe ? " done" : ""}" data-act="cal">${f.calMe ? "✓ In calendar" : "📅 Add to calendar"}</button>
      <button class="ghost chat-btn" data-act="chat">💬 Chat${f.unread ? `<b class="unread">${f.unread}</b>` : ""}</button></div></div>`;
  if (f.prop && f.prop.by === "me") return `<div class="bout-foot"><div class="status">Proposal sent. Waiting for ${n} to answer <span class="dots3"><i></i><i></i><i></i></span></div>
      <button class="ghost" data-act="change">Change proposal</button></div>`;
  if (f.prop && f.prop.by === "them") return `<div class="bout-foot"><div class="resp">
      <button class="cta" data-act="accept">Accept</button><button class="ghost" data-act="counter">New time</button><button class="ghost" data-act="decline">Reject</button></div></div>`;
  const ready = f.d.when && f.d.place;
  return `<div class="bout-foot">${f.declined ? `<div class="status bad">${n} declined your last proposal. Try another time or place.</div>` : ""}
      <button class="cta" data-act="send" ${ready ? "" : "disabled"}>${ready ? `Send proposal to ${n}` : "Add a time and a place to propose"}</button></div>`;
}

function renderFights(){
  const all = S.fights, tba = all.filter(f => !isBooked(f)), booked = all.filter(isBooked);
  $("#cAll").textContent = all.length; $("#cTba").textContent = tba.length; $("#cBooked").textContent = booked.length;
  document.querySelectorAll("#filters button").forEach(b => b.classList.toggle("on", b.dataset.f === filter));
  const list = filter === "tba" ? tba : filter === "booked" ? booked : all;
  const chals = "";
  if (!all.length && !chals) { $("#fightList").innerHTML = `<div class="nothing">No fights yet.<br>Swipe right on someone, or challenge a friend.</div>`; return; }
  if (!list.length && !chals) { $("#fightList").innerHTML = `<div class="nothing">${filter === "booked" ? "Nothing booked yet. Agree on a time and a place first." : "Every fight is booked. Nice."}</div>`; return; }
  $("#fightList").innerHTML = chals + list.map(f => `<div class="bout" data-id="${f.id}">${fightPoster(f)}${footFor(f)}</div>`).join("");
}
$("#fightList").onclick = e => {
  const act = e.target.closest("[data-act]"); if (!act) return;
  const box = act.closest(".bout");
  const f = S.fights.find(x => x.id === box.dataset.id), a = act.dataset.act;
  if (a === "time") openTime(f);
  if (a === "place") openPlace(f);
  if (a === "cal") ics(f);
  if (a === "chat") openChat(f);
  if (a === "send") sendProposal(f);
  if (a === "change") { f.prop = null; save(); renderFights(); updateBadge(); toast("Proposal withdrawn. Change it and send it again."); }
  if (a === "accept") book(f, "me");
  if (a === "decline") { f.prop = null; save(); renderFights(); updateBadge(); toast(`You rejected it. Propose a time and a place that suits you.`); }
  if (a === "counter") { f.d = { when: f.prop.when, place: f.prop.place }; f.prop = null; save(); renderFights(); updateBadge(); openTime(f); }
};

function sendProposal(f){
  if (!f.d.when || !f.d.place) return;
  if (f.d.when < Date.now()) return toast("That time has passed. Pick a later one.");
  f.prop = { when: f.d.when, place: f.d.place, by: "me" }; f.rounds = (f.rounds || 0) + 1; f.declined = false;
  save(); renderFights(); updateBadge(); scheduleResponse(f);
  toast(`Proposal sent to ${byId(f.opp).name}.`);
}
/* Simulated opponent: mostly accepts, sometimes declines or proposes something else on the first round. */
const replyTimers = {};
function scheduleResponse(f){
  clearTimeout(replyTimers[f.id]);
  replyTimers[f.id] = setTimeout(() => {
    const live = S.fights.find(x => x.id === f.id); if (!live || !live.prop || live.prop.by !== "me") return;
    const t = byId(live.opp), roll = hash(live.id + "#" + live.rounds) % 6;
    if (live.rounds === 1 && roll === 0) {
      const p = live.prop; live.prop = null; live.declined = true; save();
      notify(t, `Declined ${sum(p.when, p.place)}. Propose another time or place.`);
    } else if (live.rounds === 1 && roll <= 2) {
      const when = live.prop.when + 86400000, others = SPOTS.filter(s => s.name !== live.prop.place.name);
      live.prop = { when, place: { ...others[hash(live.id) % others.length] }, by: "them" }; save();
      notify(t, `Proposes something else: ${sum(when, live.prop.place)}. Accept, decline or propose new.`);
    } else return book(live, "them");
    refresh();
  }, 2600 + Math.random() * 1500);
}
/* Simulated: about half of your opponents send the first proposal themselves if you're slow. */
const firstTimers = {};
function scheduleTheirFirst(f){
  if (hash(f.id) % 2 || f.prop || f.booked) return;
  clearTimeout(firstTimers[f.id]);
  firstTimers[f.id] = setTimeout(() => {
    const live = S.fights.find(x => x.id === f.id); if (!live || live.prop || live.booked || live.d.when || live.d.place) return;
    const d = new Date(); d.setDate(d.getDate() + 2); d.setHours(18, 30, 0, 0);
    live.prop = { when: d.getTime(), place: { ...SPOTS[hash(live.opp) % SPOTS.length] }, by: "them" }; save();
    notify(byId(live.opp), `Proposes ${sum(live.prop.when, live.prop.place)}. Accept, decline or propose new.`);
    refresh();
  }, 9000 + Math.random() * 5000);
}
function book(f, acceptedBy){
  const t = byId(f.opp);
  f.booked = true; f.when = f.prop.when; f.place = f.prop.place; f.prop = null; f.declined = false;
  f.chat = f.chat || [{ by: "sys", text: `You both agreed: ${sum(f.when, f.place)}. Say hi.`, t: Date.now() }];
  save(); scheduleTheirCal(f); scheduleHello(f);
  if (acceptedBy === "them") notify(t, `Accepted ${sum(f.when, f.place)}. It's on. Add it to your calendar.`);
  else toast(`🥊 It's on. Chat with ${t.name} is open.`);
  refresh();
}
/* Simulated: once you agree, the other boxer opens the chat with a message. */
function scheduleHello(f){
  if (byId(f.opp).guest || f.chat.some(m => m.by === "them")) return;
  setTimeout(() => {
    const live = S.fights.find(x => x.id === f.id); if (!live || !live.booked || live.chat.some(m => m.by === "them")) return;
    live.chat.push({ by: "them", text: `Så er det aftalt 🥊 Vi ses ${fmtDay(live.when)} kl. ${fmtTime(live.when)}.`, t: Date.now() });
    if (chatF === live && !$("#chat").hidden) renderChat(); else live.unread = (live.unread || 0) + 1;
    save(); refresh();
  }, 4000 + Math.random() * 2000);
}
function refresh(){ updateBadge(); if ($("#vFights").classList.contains("on")) renderFights(); if ($("#vChallenge").classList.contains("on")) renderChallenge(); if ($("#vChat").classList.contains("on")) renderChatList(); }

/* Who has put the fight in their calendar, shown just above the button. */
function calLine(f){
  const t = byId(f.opp);
  const txt = f.calMe && f.calThem ? "📅 Both added to their calendar"
    : f.calThem ? `📅 ${esc(t.name)} added it to their calendar`
    : f.calMe ? "📅 You added it to your calendar" : "";
  return txt ? `<div class="cal-line${f.calMe && f.calThem ? " both" : ""}">${txt}</div>` : "";
}
/* Simulated: the other boxer adds it to their calendar a few seconds after you both agree. */
const calTimers = {};
function scheduleTheirCal(f){
  if (byId(f.opp).guest) return;
  clearTimeout(calTimers[f.id]);
  calTimers[f.id] = setTimeout(() => {
    const live = S.fights.find(x => x.id === f.id); if (!live || !live.booked || live.calThem) return;
    live.calThem = true; save(); refresh();
  }, 3500 + Math.random() * 3000);
}
function updateBadge(){ const n = S.fights.filter(needsMe).length; $("#badge").hidden = !n; $("#badge").textContent = n;
  const u = S.fights.reduce((s, f) => s + (f.unread || 0), 0); $("#chatBadge").hidden = !u; $("#chatBadge").textContent = u; }

/* ---------- e-mail notifications (simulated: shown as a mail preview, nothing is sent) ---------- */
let mailT;
function notify(t, body, quiet){
  const subject = `${t.name} aka ${t.nick} vil slås`;
  if (!(S.me.mail && S.me.email)) return quiet ? null : toast(`${subject}. ${body}`);
  const m = $("#mail");
  m.innerHTML = `<div class="mi">✉️</div><div class="mt"><small>FIGHTCLUB · E-MAIL TO ${esc(S.me.email)}</small><b>${esc(subject)}</b><span>${body}</span></div>`;
  m.classList.add("on"); clearTimeout(mailT); mailT = setTimeout(() => m.classList.remove("on"), 5200);
}
$("#mail").onclick = () => $("#mail").classList.remove("on");

/* ---------- chat: opens once you agree on time and place ---------- */
let chatF = null;
const BANTER = ["See you there. Bring your gloves 🥊", "Hope you've been training.", "I'll go easy on you. Maybe.", "Loser buys the beers after 🍺",
  "Warm up at the spot 15 min before?", "👊", "Mouthguard. Don't forget it.", "Can't wait."];
function openChat(f){
  chatF = f; f.unread = 0; save(); refresh(); const t = byId(f.opp);
  $("#chatWho").innerHTML = `<div class="ava">${poster(t, true)}</div><div><b>${esc(t.name)}</b><small>“${esc(t.nick)}” · ${sum(f.when, f.place)}</small></div>`;
  renderChat(); $("#chat").hidden = false; setTimeout(() => $("#chatIn").focus(), 60);
}
function renderChat(){
  const box = $("#chatMsgs");
  box.innerHTML = chatF.chat.map(m => `<div class="msg ${m.by}">${esc(m.text)}</div>`).join("") + (chatF.typing ? `<div class="msg them typing"><span class="dots3"><i></i><i></i><i></i></span></div>` : "");
  box.scrollTop = box.scrollHeight;
}
function sendChat(){
  const v = $("#chatIn").value.trim(); if (!v || !chatF) return;
  const f = chatF; f.chat.push({ by: "me", text: v, t: Date.now() }); $("#chatIn").value = ""; save(); renderChat();
  if (byId(f.opp).guest) return;
  setTimeout(() => { f.typing = true; if (chatF === f) renderChat(); }, 600);
  setTimeout(() => {
    f.typing = false; f.chat.push({ by: "them", text: BANTER[f.chat.filter(m => m.by === "them").length % BANTER.length], t: Date.now() });
    if (chatF === f && !$("#chat").hidden) renderChat(); else { f.unread = (f.unread || 0) + 1; refresh(); }
    save();
  }, 1800 + Math.random() * 1200);
}
function renderChatList(){
  const fs = S.fights.filter(f => isBooked(f) && f.chat).sort((x, y) => ((y.chat.at(-1) || {}).t || 0) - ((x.chat.at(-1) || {}).t || 0));
  $("#chatList").innerHTML = fs.length ? fs.map(f => {
    const t = byId(f.opp), last = f.chat.filter(m => m.by !== "sys").at(-1);
    return `<button class="crow ${f.unread ? "new" : ""}" data-id="${f.id}"><div class="ava">${poster(t, true)}</div>
      <div class="mid"><b>${esc(t.name)} <span style="color:var(--paper-dim);font-weight:600;font-size:13px">“${esc(t.nick)}”</span></b>
      <small>${last ? (last.by === "me" ? "You: " : "") + esc(last.text) : "🔒 " + sum(f.when, f.place)}</small></div>
      ${f.unread ? `<span class="unread">${f.unread}</span>` : ""}</button>`;
  }).join("") : `<div class="nothing">No chats yet.<br>Agree on a time and a place for a fight, and the chat opens.</div>`;
}
$("#chatList").onclick = e => { const r = e.target.closest(".crow"); if (r) openChat(S.fights.find(f => f.id === r.dataset.id)); };
$("#chatSend").onclick = sendChat;
$("#chatIn").onkeydown = e => { if (e.key === "Enter") sendChat(); };
$("#chatBack").onclick = () => { $("#chat").hidden = true; chatF = null; refresh(); };

/* ---------- fight filters (who shows up in Swipe) ---------- */
const genderOf = r => r.img && r.img.startsWith("Females/") ? "f" : "m";
function openFilters(){
  $("#fG").innerHTML = [["f", "Women"], ["m", "Men"]].map(([k, l]) => `<button data-g="${k}" class="${S.want.g.includes(k) ? "sel" : ""}">${l}</button>`).join("");
  $("#fW").innerHTML = `<button data-w="any" class="${S.want.wc.length ? "" : "sel"}">Any</button>` +
    CLASSES.map((c, i) => `<button data-w="${i}" class="${S.want.wc.includes(i) ? "sel" : ""}">${c.short}<small>${c.range}</small></button>`).join("");
  openSheet("#sheetFilter");
}
$("#fG").onclick = e => {
  const b = e.target.closest("button"); if (!b) return;
  const g = b.dataset.g, on = S.want.g.includes(g);
  if (on && S.want.g.length === 1) return toast("Pick at least one.");
  S.want.g = on ? S.want.g.filter(x => x !== g) : [...S.want.g, g]; b.classList.toggle("sel", !on);
};
$("#fW").onclick = e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.w === "any") S.want.wc = [];
  else { const i = +b.dataset.w; S.want.wc = S.want.wc.includes(i) ? S.want.wc.filter(x => x !== i) : [...S.want.wc, i]; }
  document.querySelectorAll("#fW button").forEach(x => x.classList.toggle("sel", x.dataset.w === "any" ? !S.want.wc.length : S.want.wc.includes(+x.dataset.w)));
};
$("#fOk").onclick = () => { save(); closeSheets(); renderDeck(); paintFilterBtn(); };
$("#fBtn").onclick = openFilters;
function paintFilterBtn(){ const n = (S.want.g.length < 2 ? 1 : 0) + (S.want.wc.length ? 1 : 0); $("#fBtn").classList.toggle("active", !!n); }




/* ---------- challenge a friend ---------- */
function newChallenge(){ return { id: "c" + Date.now(), kind: "challenge", d: { when: null, place: null } }; }
function openChallenge(){ S.chal = S.chal && !S.chal.sentAt ? S.chal : newChallenge(); renderChallenge(); }
function renderChallenge(){
  const c = S.chal, ready = c.d.when && c.d.place;
  $("#chalBody").innerHTML = `<div class="bout chal">${fightPoster(c, { name: "???", nick: "" })}</div>
    <p class="chal-sub">Your poster, with an empty corner for your friend. Pick a time and a place, then send the link.</p>
    <button class="cta" id="chalSend" ${ready ? "" : "disabled"}>${ready ? "🔗 Send challenge link" : "Add a time and a place first"}</button>`;
  renderSent();
  $("#chalSend").onclick = async () => {
    $("#chalSend").disabled = true;
    c.sentAt = Date.now(); c.when = c.d.when; c.place = c.d.place; c.url = await challengeUrl(c);
    S.challenges.unshift(c); S.chal = null; save();
    openChallenge(); $("#vChallenge .list").scrollTop = 0; shareChallenge(c);
  };
}
$("#chalBody").onclick = e => {
  const act = e.target.closest("[data-act]"); if (!act) return;
  if (act.dataset.act === "time") openTime(S.chal);
  if (act.dataset.act === "place") openPlace(S.chal);
};
function renderSent(){
  $("#chalSent").innerHTML = S.challenges.length ? `<div class="sec-h">SENT CHALLENGES</div>` + S.challenges.map(c => `<div class="bout chal" data-cid="${c.id}">${fightPoster(c, { name: "???", nick: "" })}
      <div class="bout-foot"><div class="status">Challenge sent ${new Date(c.sentAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}. Waiting for your friend <span class="dots3"><i></i><i></i><i></i></span></div>
      <div class="resp two"><button class="ghost" data-act="reshare">🔗 Share link again</button><button class="ghost" data-act="withdraw">Withdraw</button></div></div></div>`).join("") : "";
}
$("#chalSent").onclick = e => {
  const act = e.target.closest("[data-act]"); if (!act) return;
  const c = S.challenges.find(x => x.id === act.closest(".bout").dataset.cid);
  if (act.dataset.act === "reshare") shareChallenge(c);
  if (act.dataset.act === "withdraw") { S.challenges = S.challenges.filter(x => x !== c); save(); renderSent(); toast("Challenge withdrawn."); }
};

const b64u = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));
/* The link carries the challenge itself: /vs/<data>.<small tinted photo>. Its preview shows your poster half vs an empty corner. */
function tintedThumb(src){
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const W = 144, H = 192, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const x = cv.getContext("2d"), s = Math.max(W / img.width, H / img.height);
      x.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 3, img.width * s, img.height * s);
      const d = x.getImageData(0, 0, W, H), p = d.data;
      const pal = [[74, 6, 12], [158, 24, 34], [226, 76, 70], [248, 178, 164]];   // crimson duotone, like the poster filter
      for (let i = 0; i < p.length; i += 4) { const l = (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) / 255, c = pal[Math.min(3, Math.floor(l * 4))]; p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; }
      x.putImageData(d, 0, 0);
      res(cv.toDataURL("image/jpeg", .6).split(",")[1].replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""));
    };
    img.onerror = () => res("");
    img.src = src;
  });
}
async function challengeUrl(c){
  const me = S.me;
  const data = { i: c.id, n: me.name, a: me.nick, w: me.wc, t: c.when, p: { n: c.place.name, la: +c.place.lat.toFixed(5), lo: +c.place.lng.toFixed(5) } };
  const ph = me.img ? await tintedThumb(src(me.img)) : "";
  return location.origin + "/vs/" + b64u(JSON.stringify(data)) + (ph ? "." + ph : "");
}
/* "fredag 26. december kl. 19:00" */
function daWhen(t){
  const d = new Date(t), D = ["søndag","mandag","tirsdag","onsdag","torsdag","fredag","lørdag"], M = ["januar","februar","marts","april","maj","juni","juli","august","september","oktober","november","december"];
  return `${D[d.getDay()]} ${d.getDate()}. ${M[d.getMonth()]} kl. ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
async function shareChallenge(c){
  const title = `${S.me.name} vil slås`;
  const text = `Skal vi slås ${daWhen(c.when)} og ${c.place.name}`;
  if (navigator.share) { try { await navigator.share({ title, text, url: c.url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  $("#shareTitle").textContent = title; $("#shareText").textContent = text; $("#shareUrl").value = c.url;
  openSheet("#sheetShare");
}
$("#shareCopy").onclick = async () => {
  const v = $("#shareText").textContent + "\n" + $("#shareUrl").value;
  try { await navigator.clipboard.writeText(v); } catch { $("#shareUrl").select(); document.execCommand("copy"); }
  toast("Link copied. Paste it to your friend.");
};

/* Opening someone's challenge link */
function readIncoming(){
  const m = location.hash.match(/^#vs=([\w-]+)(?:\.([\w-]+))?/);
  if (m) {
    try { const c = JSON.parse(unb64u(m[1])); if (m[2]) c.ph = "data:image/jpeg;base64," + m[2].replace(/-/g, "+").replace(/_/g, "/"); localStorage.setItem("fc-incoming", JSON.stringify(c)); } catch {}
    history.replaceState(null, "", location.pathname + location.search);
  }
  try { return JSON.parse(localStorage.getItem("fc-incoming")); } catch { return null; }
}
let incoming = readIncoming();
if (incoming) document.title = `${incoming.n} vil slås`;
function showIncoming(){
  if (!incoming || !S.me) return false;
  const c = incoming;
  if (S.challenges.some(x => x.id === c.i)) { localStorage.removeItem("fc-incoming"); incoming = null; toast("That's your own challenge link. Send it to a friend."); return false; }
  const guest = { id: "g_" + c.i, name: c.n, nick: c.a, wc: c.w, img: c.ph || null, guest: true };
  const place = { name: c.p.n, lat: c.p.la, lng: c.p.lo };
  $("#inviteBody").innerHTML = `<div class="kicker">YOU'VE BEEN CHALLENGED</div>
    <h1>${esc(c.n).toUpperCase()}<br><span>VIL SLÅS</span></h1>
    <div class="inv-poster">${poster(guest)}</div>
    <p><b>${esc(c.n)}</b> aka “${esc(c.a)}” · ${CLASSES[c.w] ? CLASSES[c.w].name : ""}<br>${sum(c.t, place)}</p>
    <button class="cta" id="invYes">Accept the fight</button>
    <div class="row2"><button class="ghost" id="invNew">Propose new time</button><button class="ghost" id="invNo">Not now</button></div>`;
  const take = () => {
    S.guests[guest.id] = guest;
    let f = S.fights.find(x => x.opp === guest.id);
    if (!f) { f = { id: "f" + Date.now(), opp: guest.id, d: { when: null, place: null }, matchedAt: Date.now(), prop: { when: c.t, place, by: "them" } }; S.fights.unshift(f); }
    localStorage.removeItem("fc-incoming"); incoming = null; $("#invite").hidden = true; document.title = "FightClub";
    return f;
  };
  $("#invYes").onclick = () => { const f = take(); filter = "all"; show("vFights"); if (f.prop) book(f, "me"); };
  $("#invNew").onclick = () => { const f = take(); f.d = { when: c.t, place }; f.prop = null; save(); filter = "all"; show("vFights"); openTime(f); };
  $("#invNo").onclick = () => { localStorage.removeItem("fc-incoming"); incoming = null; $("#invite").hidden = true; };
  $("#invite").hidden = false;
  return true;
}

/* ---------- liquid glass: time ---------- */
let editing = null, pickDay = null;
function openSheet(id){ $("#scrim").classList.add("on"); $(id).classList.add("on"); }
function closeSheets(){ document.querySelectorAll(".sheet").forEach(s => s.classList.remove("on")); $("#scrim").classList.remove("on"); stopCam(); }
$("#scrim").onclick = closeSheets;

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6);       // 06–23
const MINS = [0, 15, 30, 45];
function buildWheel(el, values){
  el.innerHTML = `<div class="pad"></div>` + values.map(v => `<div>${String(v).padStart(2,"0")}</div>`).join("") + `<div class="pad"></div>`;
}
const wheelValue = (el, values) => values[Math.max(0, Math.min(values.length - 1, Math.round(el.scrollTop / 36)))];
function setWheel(el, values, v){ el.scrollTop = Math.max(0, values.indexOf(v)) * 36; }

function openTime(f){
  if (isBooked(f)) return toast("Time and place are locked for this fight.");
  if (f.prop) return toast("A proposal is on the table. Answer it or change it first.");
  editing = f; const base = f.d.when ? new Date(f.d.when) : (() => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(19, 0, 0, 0); return d; })();
  $("#timeSub").textContent = f.kind === "challenge" ? "Challenge a friend" : `vs ${byId(f.opp).name} “${byId(f.opp).nick}”`;
  const today = new Date(); today.setHours(0,0,0,0);
  const days = Array.from({ length: 21 }, (_, i) => { const d = new Date(today); d.setDate(d.getDate() + i); return d; });
  pickDay = new Date(base); pickDay.setHours(0,0,0,0);
  $("#days").innerHTML = days.map(d => `<button class="day${d.getTime() === pickDay.getTime() ? " sel" : ""}" data-t="${d.getTime()}">
    <small>${d.toLocaleDateString(undefined, { weekday: "short" }).toUpperCase()}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString(undefined, { month: "short" }).toUpperCase()}</small></button>`).join("");
  buildWheel($("#wH"), HOURS); buildWheel($("#wM"), MINS);
  openSheet("#sheetTime");
  requestAnimationFrame(() => {
    setWheel($("#wH"), HOURS, base.getHours()); setWheel($("#wM"), MINS, MINS.reduce((a, m) => Math.abs(m - base.getMinutes()) < Math.abs(a - base.getMinutes()) ? m : a, 0));
    const sel = $("#days .sel"); if (sel) $("#days").scrollLeft = sel.offsetLeft - $("#days").clientWidth / 2 + sel.clientWidth / 2;
  });
}
$("#days").onclick = e => { const b = e.target.closest(".day"); if (!b) return; pickDay = new Date(+b.dataset.t); document.querySelectorAll(".day").forEach(d => d.classList.toggle("sel", d === b)); };
$("#timeOk").onclick = () => {
  const d = new Date(pickDay); d.setHours(wheelValue($("#wH"), HOURS), wheelValue($("#wM"), MINS), 0, 0);
  if (d.getTime() < Date.now()) { toast("That's in the past. Pick a later time."); return; }
  editing.d.when = d.getTime(); save(); closeSheets(); refresh();
};

/* ---------- liquid glass: place (map of Copenhagen) ---------- */
let map = null, marker = null, picked = null;
function loadLeaflet(){
  if (window.L) return Promise.resolve(true);
  return new Promise(res => {
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"; document.head.appendChild(css);
    const s = document.createElement("script"); s.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    s.onload = () => res(true); s.onerror = () => res(false); document.head.appendChild(s);
  });
}
function dropPin(lat, lng, name){
  picked = { lat, lng, name: name || "" };
  $("#placeName").value = picked.name; $("#placeOk").disabled = !picked.name;
  if (map) {
    const icon = L.divIcon({ className: "", html: '<div class="pin"></div>', iconSize: [26, 26], iconAnchor: [13, 30] });
    if (marker) marker.setLatLng([lat, lng]); else marker = L.marker([lat, lng], { icon }).addTo(map);
    map.panTo([lat, lng]);
  }
  document.querySelectorAll("#spots button").forEach(b => b.classList.toggle("sel", b.textContent === name));
  if (!name) $("#placeName").focus();
}
async function openPlace(f){
  if (isBooked(f)) return toast("Time and place are locked for this fight.");
  if (f.prop) return toast("A proposal is on the table. Answer it or change it first.");
  editing = f; picked = f.d.place ? { ...f.d.place } : null;
  $("#spots").innerHTML = SPOTS.map(s => `<button>${s.name}</button>`).join("");
  $("#placeName").value = picked?.name || ""; $("#placeOk").disabled = !picked;
  openSheet("#sheetPlace");
  const ok = await loadLeaflet();
  if (!ok) { $("#map").innerHTML = `<div class="nothing" style="padding:110px 20px">The map needs an internet connection.<br>Pick a spot below.</div>`; return; }
  if (!map) {
    map = L.map("map", { zoomControl: false, attributionControl: true }).setView([55.6786, 12.5689], 13);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, className: "dark-tiles", attribution: "© OpenStreetMap contributors" }).addTo(map);
    map.on("click", e => dropPin(e.latlng.lat, e.latlng.lng, ""));
  }
  setTimeout(() => { map.invalidateSize(); if (picked) dropPin(picked.lat, picked.lng, picked.name); else if (marker) { marker.remove(); marker = null; } }, 350);
}
$("#spots").onclick = e => { const b = e.target.closest("button"); if (!b) return; const s = SPOTS.find(x => x.name === b.textContent); dropPin(s.lat, s.lng, s.name); };
$("#placeName").oninput = e => { if (!picked) picked = { lat: 55.6786, lng: 12.5689 }; picked.name = e.target.value.trim(); $("#placeOk").disabled = !picked.name; };
$("#placeOk").onclick = () => { editing.d.place = { ...picked }; save(); closeSheets(); refresh(); };

/* ---------- calendar ---------- */
function ics(f){
  const t = byId(f.opp), z = x => new Date(x).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const e = s => String(s).replace(/([,;\\])/g, "\\$1");
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//FightClub//Prototype//EN", "BEGIN:VEVENT",
    `UID:${f.id}@fightclub`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(f.when)}`, `DTEND:${z(f.when + 3600000)}`,
    `SUMMARY:FIGHTCLUB: ${e(S.me.name)} vs ${e(t.name)}`, `LOCATION:${e(f.place.name)}`, `GEO:${f.place.lat};${f.place.lng}`,
    `DESCRIPTION:“${e(S.me.nick)}” vs “${e(t.nick)}”. Bring gloves and a mouthguard.`,
    "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
  a.download = `fightclub-${S.me.name}-vs-${t.name}.ics`.toLowerCase(); a.click();
  f.calMe = true; save(); renderFights();
}

/* =========================================================
   YOUR PROFILE
   ========================================================= */
function renderProfile(){
  const me = S.me;
  $("#profPreview").innerHTML = `<div class="wc-band">${CLASSES[me.wc].short}<small>${CLASSES[me.wc].range}</small></div>` + poster(me) +
    `<div class="card" style="position:absolute;inset:auto 0 0 0;background:none;box-shadow:none;cursor:default"><div class="info"><div class="name">${esc(me.name).toUpperCase()}</div><div class="aka">a.k.a. “${esc(me.nick)}”</div></div></div>`;
  $("#pName").value = me.name; $("#pAka").value = me.nick;
  $("#pEmail").value = me.email || ""; $("#pMail").checked = !!me.mail;
  $("#pKg").value = me.kg; paintRange($("#pKg")); $("#pKgNum").textContent = me.kg; $("#pWc").textContent = CLASSES[me.wc].name.toUpperCase();
}
let savedT;
function profileSaved(){ save(); renderProfile(); renderDeck(); $("#saved").textContent = "Saved ✓"; clearTimeout(savedT); savedT = setTimeout(() => $("#saved").textContent = "", 1400); }
$("#pName").onchange = e => { if (e.target.value.trim()) { S.me.name = e.target.value.trim(); profileSaved(); } };
$("#pAka").onchange = e => { if (e.target.value.trim()) { S.me.nick = e.target.value.trim(); profileSaved(); } };
$("#pKg").oninput = e => { S.me.kg = +e.target.value; S.me.wc = classFor(S.me.kg); paintRange(e.target); $("#pKgNum").textContent = S.me.kg; $("#pWc").textContent = CLASSES[S.me.wc].name.toUpperCase(); };
$("#pKg").onchange = profileSaved;
$("#pEmail").onchange = e => { const v = e.target.value.trim(); if (v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return toast("That doesn't look like an e-mail address."); S.me.email = v; if (v && !S.me.mail) S.me.mail = true; profileSaved(); };
$("#pMail").onchange = e => { if (e.target.checked && !S.me.email) { e.target.checked = false; $("#pEmail").focus(); return toast("Add your e-mail first."); } S.me.mail = e.target.checked; profileSaved(); };
$("#profPhoto").onclick = async () => { openSheet("#sheetCam"); await startCam($("#camVideo2"), $("#camHint2")); };
$("#shutter2").onclick = () => { const d = snap($("#camVideo2")); if (d) { S.me.img = d; closeSheets(); profileSaved(); toast("New fight face saved."); } };
$("#camCancel").onclick = closeSheets;

/* ---------- misc ---------- */
let tt;
function toast(msg){ const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 3000); }
function resetAll(){
  if (!confirm("Start over? This deletes your profile and fights in this browser.")) return;
  localStorage.removeItem(KEY); location.reload();
}
document.addEventListener("keydown", e => {
  if (!$("#ob").hidden || !$("#login").hidden || !$("#chat").hidden || !$("#invite").hidden || document.querySelector(".sheet.on") || e.target.matches("input")) return;
  if ($("#match").classList.contains("on")) { if (e.key === "Escape") $("#match").classList.remove("on"); return; }
  if (!$("#vSwipe").classList.contains("on")) return;
  if (e.key === "ArrowRight") decide(true);
  if (e.key === "ArrowLeft") decide(false);
});

/* Boot: the splash's "Enter arena" leads into onboarding, or straight into the app if you've done it. */
function afterSplash(){
  if (isOver()) return selfDestruct();
  if (!S.me) return startOnboarding();
  if (sessionStorage.getItem("fc-in")) return startApp();
  showLogin();
}
function setLoginKg(kg){ const el = $("#lgKg"); el.value = kg; paintRange(el); $("#lgKgNum").textContent = kg; $("#lgWc").textContent = CLASSES[classFor(+kg)].name.toUpperCase(); }
$("#lgKg").oninput = e => setLoginKg(e.target.value);
function showLogin(){ hidePasswords(); $("#login").hidden = false; setLoginKg(72); $("#lgPw").value = ""; $("#lgErr").textContent = ""; }
async function tryLogin(){
  /* Your weight class + password identify you. Matching on the class (not the exact kg) forgives a few kilos up or down. */
  const ok = classFor(+$("#lgKg").value) === S.me.wc && (!S.me.pw || await pwHash($("#lgPw").value) === S.me.pw);
  if (!ok) { $("#lgErr").textContent = "Wrong weight class or password. Try again, champ."; $("#login").animate([{transform:"translateX(0)"},{transform:"translateX(-10px)"},{transform:"translateX(10px)"},{transform:"translateX(0)"}],{duration:300}); return; }
  sessionStorage.setItem("fc-in", "1"); $("#login").hidden = true; $("#lgPw").value = ""; $("#lgErr").textContent = ""; startApp();
  toast(`Welcome back, ${S.me.nick}.`);
}
$("#lgGo").onclick = tryLogin;
$("#lgPw").onkeydown = e => { if (e.key === "Enter") tryLogin(); };
$("#lgNew").onclick = resetAll;
$("#logout").onclick = () => {
  sessionStorage.removeItem("fc-in"); $("#topbar").hidden = true; $("#nav").hidden = true;
  document.querySelectorAll(".view").forEach(v => v.classList.remove("on"));
  showLogin();
};
