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
   STATE: lives on the server. This browser keeps your login, your filters and unsent drafts.
   ========================================================= */
let TOKEN = localStorage.getItem("fc-token");
const local = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const fresh = () => ({ me: null, people: [], seen: [], fights: [], challenges: [], members: 0, ver: -1, verAll: -1,
  want: local("fc-want", { g: ["f", "m"], wc: [] }), chal: local("fc-chal", null) });
let S = fresh();
const drafts = local("fc-drafts", {});                 // fight id -> { when, place, counter }
function save(){
  try {
    S.fights.forEach(f => { if (f.d && (f.d.when || f.d.place || f.d.counter)) drafts[f.id] = f.d; else delete drafts[f.id]; });
    localStorage.setItem("fc-drafts", JSON.stringify(drafts)); localStorage.setItem("fc-want", JSON.stringify(S.want));
    localStorage.setItem("fc-chal", JSON.stringify(S.chal || null));
  } catch {}
}
function setToken(t){ TOKEN = t; if (t) localStorage.setItem("fc-token", t); else localStorage.removeItem("fc-token"); }

const $ = s => document.querySelector(s);
const src = p => p.startsWith("data:") || p.startsWith("/") ? p : encodeURI(p);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));
function hash(str){ let h = 2166136261; for (const c of String(str)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const withImg = p => ({ ...p, img: `/img/${p.id}?v=${p.v || 1}` });
const GONE = id => ({ id, name: "Gone", nick: "left the club", wc: 0, img: null });
const byId = id => id === S.me?.id ? S.me : S.people.find(p => p.id === id) || GONE(id);

/* ---------- talking to the server ---------- */
async function api(op, body, quiet){
  let r, j = {};
  try {
    r = await fetch(`/api/app?op=${op}`, { method: op === "stats" ? "GET" : "POST", headers: { "content-type": "application/json", "x-token": TOKEN || "" }, body: op === "stats" ? undefined : JSON.stringify(body || {}) });
    j = await r.json().catch(() => ({}));
  } catch { if (!quiet) toast("No connection. Check your internet and try again."); throw new Error("offline"); }
  if (r.status === 410 || j.over) { selfDestruct(); throw new Error("over"); }
  if (r.status === 401 && TOKEN) { setToken(null); clearInterval(pollT); showLogin(); }
  if (!r.ok) { if (!quiet) toast(j.error || "Something went wrong. Try again."); throw new Error(j.error || r.status); }
  return j;
}
async function stats(){ try { const s = await api("stats", null, true); S.members = s.members; } catch {} paintLimits(); return S.members; }

/* Pull everything, then tell you what changed since last time. */
const myMatches = new Set();
let syncing = null;
async function sync(first){
  while (syncing) await syncing.catch(() => {});      // a check already running may predate your last action: wait, then pull again
  syncing = (async () => {
    const r = await api("sync", null, true);
    const before = new Map(S.fights.map(f => [f.id, f])), hadData = S.ver >= 0 && !first;
    S.me = withImg(r.me); S.people = r.people.map(withImg); S.seen = r.seen; S.members = r.members; S.ver = r.ver; S.verAll = r.verAll;
    S.challenges = r.challenges.map(c => ({ ...c, kind: "challenge", d: { when: c.when, place: c.place }, url: `${location.origin}/vs/${c.id}` }));
    S.fights = r.fights.map(f => {
      const d = drafts[f.id] || { when: null, place: null };
      if (d.counter && !(f.prop && f.prop.by === "them")) delete d.counter;
      return { ...f, d, prop: d.counter ? null : f.prop, theirs: d.counter ? f.prop : null };
    });
    if (chatF) { const live = S.fights.find(f => f.id === chatF.id); if (live) { chatF = live; live.unread = 0; } }
    if (hadData) S.fights.forEach(f => {
      const p = before.get(f.id), t = byId(f.opp);
      if (!p) { if (!myMatches.has(f.id)) showMatch(f); return; }
      if (f.booked && !p.booked) return notify(t, `It's on: ${sum(f.when, f.place)}. Add it to your calendar.`);
      if (f.prop && f.prop.by === "them" && (!p.prop || p.prop.by !== "them" || p.prop.when !== f.prop.when || p.prop.place.name !== f.prop.place.name))
        return notify(t, `Proposes ${sum(f.prop.when, f.prop.place)}. Accept, reject or pick a new time.`);
      if (f.declined && !p.declined) return notify(t, "Rejected your proposal. Try another time or place.");
      const fresh = f.chat.slice(p.chat.length).filter(m => m.by === "them");
      if (fresh.length && chatF?.id !== f.id) notify(t, "💬 " + esc(fresh.at(-1).text), false, true);
    });
    save(); refresh(); if (chatF && !$("#chat").hidden) { renderChat(); if (chatF.unread !== undefined) api("act", { fid: chatF.id, act: "read" }, true).catch(() => {}); }
    paintLimits();
  })().finally(() => { syncing = null; });
  return syncing;
}
/* Check for news every few seconds (faster while a chat is open); only pull everything when something changed. */
let pollT;
function startPolling(){
  clearInterval(pollT);
  pollT = setInterval(async () => {
    if (document.hidden || !TOKEN || !S.me) return;
    if (!$("#chat").hidden || Date.now() - lastFull > 4000) {
      lastFull = Date.now();
      try { const v = await api("ping", null, true); if (v.ver !== S.ver || v.verAll !== S.verAll) await sync(); } catch {}
    }
  }, 2000);
}
let lastFull = 0;
document.addEventListener("visibilitychange", () => { if (!document.hidden && TOKEN && S.me) sync().catch(() => {}); });
async function act(f, a, extra){
  try { await api("act", { fid: f.id, act: a, ...extra }); await sync(); return true; } catch { return false; }
}
/* =========================================================
   POSTER treatment (cards)
   ========================================================= */
const PALETTES = ["ember", "crimson", "steel"];
const palette = r => !r.id || r.id === S.me?.id || r.id === "me" ? "crimson" : PALETTES[hash(r.id) % 3];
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
const draft = { id: "", name: "", img: "", gender: "", kg: 72, wc: 5, nick: "", pw: "" };

async function startOnboarding(){
  if (isOver()) return selfDestruct();
  await stats();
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
  const btn = $("#obDone"); btn.disabled = true; btn.textContent = "Stepping in…";
  try {
    const thumb = await tintedThumb(draft.img);
    const r = await api("signup", { name: draft.name, nick: draft.nick, pw: $("#inPw").value, g: draft.gender === "woman" ? "f" : "m", kg: draft.kg, img: draft.img, thumb });
    setToken(r.token); await sync(true);
    $("#ob").hidden = true; paintLimits(); startApp();
    toast(`Welcome to the club, ${draft.nick}.`);
  } catch (e) {} finally { btn.disabled = false; btn.textContent = "Enter the club"; }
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
  $("#topbar").hidden = false; $("#nav").hidden = false;
  renderDeck(); updateBadge(); paintFilterBtn(); show("vSwipe");
  startPolling();
  setTimeout(showIncoming, 0);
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
const memberCount = () => S.members || 0;
const isOver = () => Date.now() >= CLOSES;
const pad2 = n => String(n).padStart(2, "0");
function leftParts(){ const ms = Math.max(0, CLOSES - Date.now()); return { d: Math.floor(ms / 86400000), h: Math.floor(ms / 3600000) % 24, m: Math.floor(ms / 60000) % 60, s: Math.floor(ms / 1000) % 60 }; }
function leftText(){ const p = leftParts(); return `${pad2(p.d)}:${pad2(p.h)}:${pad2(p.m)}:${pad2(p.s)}`; }   // DD:HH:MM:SS
function selfDestruct(){
  /* Wipe everything this app stored: profile, photo, password, fights, chats. */
  try { localStorage.clear(); sessionStorage.clear(); } catch {}
  TOKEN = null; S = fresh(); clearInterval(pollT);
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
  const j = $("#joined"); if (j) j.innerHTML = `<b>${Math.min(memberCount(), MAX_MEMBERS)}</b> of ${MAX_MEMBERS} boxers have joined`;
  if ($("#sheetEnd").classList.contains("on")) { const p = leftParts(); $("#endD").textContent = p.d; $("#endH").textContent = pad2(p.h); $("#endM").textContent = pad2(p.m); $("#endS").textContent = pad2(p.s); }
}
$("#closes").onclick = () => { openSheet("#sheetEnd"); paintLimits(); };
$("#endOk").onclick = closeSheets;
setInterval(() => { if (isOver()) { if ($("#endScreen").hidden || !/OVER/.test($("#endBody").textContent)) selfDestruct(); } else paintLimits(); }, 1000);
if (isOver()) selfDestruct(); else paintLimits();

/* =========================================================
   SWIPE
   ========================================================= */
const unseen = () => S.people.filter(r => !S.seen.includes(r.id));
const queue = () => unseen().filter(r => S.want.g.includes(genderOf(r)) && (!S.want.wc.length || S.want.wc.includes(r.wc)));
function cardHTML(r, behind){
  const c = CLASSES[r.wc];
  return `<div class="card${behind ? " behind" : ""}" data-id="${r.id}">
    ${poster(r)}<div class="shade"></div>
    <div class="wc-band">${c.short}<small>${c.range}</small></div>
    <div class="stamp fight">FIGHT</div><div class="stamp duck">DUCK</div>
    <div class="info"><div class="name">${esc(r.name).toUpperCase()}</div><div class="aka">a.k.a. “${esc(r.nick)}”</div></div>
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
  S.seen.push(id);
  const sent = api("swipe", { to: id, right }).catch(() => null);
  setTimeout(async () => {
    busy = false; renderDeck();
    const r = await sent;
    if (r && r.match) { myMatches.add(r.match); await sync(); const f = S.fights.find(x => x.id === r.match); if (f) showMatch(f); }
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
      <figure><div class="fo">${poster(them, true)}</div><figcaption>${esc(them.name).toUpperCase()}<small>“${esc(them.nick)}”</small></figcaption></figure>
    </div>
    <p>I vil begge gerne slås. Nu skal I vælge tid og sted</p>
    <div class="btns"><button class="cta" id="mGo">Pick time and date</button><button class="ghost" id="mChat">💬 Chat</button><button class="ghost" id="mKeep">Keep swiping</button></div>`;
  m.classList.add("on");
  $("#mKeep").onclick = () => m.classList.remove("on");
  $("#mChat").onclick = () => { m.classList.remove("on"); openChat(f); };
  $("#mGo").onclick = () => { m.classList.remove("on"); openBout(f); };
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
   f.d      = your draft time/place (the slots on the poster), kept in this browser until you send it
   f.prop   = the proposal on the table: { when, place, by: "me" | "them" }
   f.booked = both accepted; f.when / f.place then hold the agreed time and place.
   The chat opens as soon as you both said fight. */
const isBooked = f => !!f.booked;
const needsMe = f => !f.booked && (!f.prop || f.prop.by === "them");
const sum = (when, place) => `${when ? fmtDay(when) + " · " + fmtTime(when) : "Date TBA · Time TBA"} · ${place ? esc(place.name) : "Place TBA"}`;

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
const chatBtn = f => `<button class="ghost chat-btn" data-act="chat">💬 Chat${f.unread ? `<b class="unread">${f.unread}</b>` : ""}</button>`;
function footFor(f){
  const t = byId(f.opp), n = esc(t.name);
  if (f.booked) return `<div class="bout-foot"><div class="status ok">✓ You both accepted. It's on.</div>${calLine(f)}
      <div class="resp two"><button class="cta cal${f.calMe ? " done" : ""}" data-act="cal">${f.calMe ? "✓ In calendar" : "📅 Add to calendar"}</button>${chatBtn(f)}</div></div>`;
  if (f.prop && f.prop.by === "me") return `<div class="bout-foot"><div class="status">Proposal sent. Waiting for ${n} to answer <span class="dots3"><i></i><i></i><i></i></span></div>
      <div class="resp two"><button class="ghost" data-act="change">Change proposal</button>${chatBtn(f)}</div></div>`;
  if (f.prop && f.prop.by === "them") return `<div class="bout-foot"><div class="resp">
      <button class="cta" data-act="accept">Accept</button><button class="ghost" data-act="counter">New time</button><button class="ghost" data-act="decline">Reject</button></div></div>`;
  const ready = f.d.when && f.d.place;
  return `<div class="bout-foot">${f.declined ? `<div class="status bad">${n} rejected your last proposal. Try another time or place.</div>` : ""}
      <div class="resp two"><button class="cta" data-act="send" ${ready ? "" : "disabled"}>${ready ? "Send proposal" : "Add time and place"}</button>${chatBtn(f)}</div></div>`;
}

function renderFights(){
  const all = S.fights, tba = all.filter(f => !isBooked(f)), booked = all.filter(isBooked);
  $("#cAll").textContent = all.length; $("#cTba").textContent = tba.length; $("#cBooked").textContent = booked.length;
  document.querySelectorAll("#filters button").forEach(b => b.classList.toggle("on", b.dataset.f === filter));
  const list = filter === "tba" ? tba : filter === "booked" ? booked : all;
  if (!all.length) { $("#fightList").innerHTML = `<div class="nothing">No fights yet.<br>Swipe right on someone, or challenge a friend.</div>`; return; }
  if (!list.length) { $("#fightList").innerHTML = `<div class="nothing">${filter === "booked" ? "Nothing booked yet. Agree on a time and a place first." : "Every fight is booked. Nice."}</div>`; return; }
  $("#fightList").innerHTML = list.map(f => `<div class="bout" data-id="${f.id}">${fightPoster(f)}${footFor(f)}</div>`).join("");
}
/* One handler for every poster: in Fights, and the one you open from a chat. */
function onBout(e){
  const act = e.target.closest("[data-act]"); if (!act) return;
  const f = S.fights.find(x => x.id === act.closest(".bout").dataset.id), a = act.dataset.act; if (!f) return;
  if (a === "time") openTime(f);
  if (a === "place") openPlace(f);
  if (a === "cal") ics(f);
  if (a === "chat") { $("#boutOv").hidden = true; openChat(f); }
  if (a === "send") sendProposal(f);
  if (a === "change") act2(f, "withdraw", "Proposal withdrawn. Change it and send it again.");
  if (a === "accept") act2(f, "accept", `🥊 It's on. Add it to your calendar.`);
  if (a === "decline") act2(f, "decline", "You rejected it. Propose a time and a place that suits you.");
  if (a === "counter") { f.d = { when: f.prop.when, place: f.prop.place, counter: true }; f.theirs = f.prop; f.prop = null; save(); refresh(); openTime(f); }
}
$("#fightList").onclick = onBout;
async function act2(f, a, msg){ if (await act(f, a)) toast(msg); }

async function sendProposal(f){
  if (!f.d.when || !f.d.place) return;
  if (f.d.when < Date.now()) return toast("That time has passed. Pick a later one.");
  const d = f.d;
  if (await act(f, "propose", { when: d.when, place: d.place })) {
    delete drafts[f.id]; const live = S.fights.find(x => x.id === f.id); if (live) live.d = { when: null, place: null };
    save(); refresh(); toast(`Proposal sent to ${byId(f.opp).name}.`);
  }
}
function refresh(){
  updateBadge(); renderDeckIfIdle();
  if ($("#vFights").classList.contains("on")) renderFights();
  if ($("#vChallenge").classList.contains("on")) renderChallenge();
  if ($("#vChat").classList.contains("on")) renderChatList();
  if (!$("#boutOv").hidden) renderBout();
  if (chatF && !$("#chat").hidden) renderCtx();
}
/* New members show up in the deck, without yanking away the card you're looking at. */
function renderDeckIfIdle(){
  const top = $("#deck .card:not(.behind)");
  if (busy || (top && queue().some(r => r.id === top.dataset.id) && queue()[0]?.id === top.dataset.id)) return;
  renderDeck();
}

/* Who has put the fight in their calendar, shown just above the button. */
function calLine(f){
  const t = byId(f.opp);
  const txt = f.calMe && f.calThem ? "📅 Both added to their calendar"
    : f.calThem ? `📅 ${esc(t.name)} added it to their calendar`
    : f.calMe ? "📅 You added it to your calendar" : "";
  return txt ? `<div class="cal-line${f.calMe && f.calThem ? " both" : ""}">${txt}</div>` : "";
}
function updateBadge(){ const n = S.fights.filter(needsMe).length; $("#badge").hidden = !n; $("#badge").textContent = n;
  const u = S.fights.reduce((s, f) => s + (f.unread || 0), 0); $("#chatBadge").hidden = !u; $("#chatBadge").textContent = u; }

/* ---------- notifications: a banner at the top while the app is open ---------- */
let mailT;
function notify(t, body, quiet, isChat){
  const subject = isChat ? `${t.name} aka ${t.nick}` : `${t.name} aka ${t.nick} vil slås`;
  const m = $("#mail");
  m.innerHTML = `<div class="mi">${isChat ? "💬" : "🥊"}</div><div class="mt"><small>FIGHTCLUB</small><b>${esc(subject)}</b><span>${body}</span></div>`;
  m.dataset.opp = t.id;
  m.classList.add("on"); clearTimeout(mailT); mailT = setTimeout(() => m.classList.remove("on"), 5200);
}
$("#mail").onclick = () => { const m = $("#mail"); m.classList.remove("on"); const f = S.fights.find(x => x.opp === m.dataset.opp); if (f) openChat(f); };

/* ---------- your poster, opened from a chat or the match screen: finish it here ---------- */
let boutF = null;
function openBout(f){ boutF = f; renderBout(); $("#boutOv").hidden = false; }
function renderBout(){
  const f = S.fights.find(x => x.id === boutF?.id); if (!f) { $("#boutOv").hidden = true; return; }
  boutF = f; $("#boutBody").innerHTML = `<div class="bout" data-id="${f.id}">${fightPoster(f)}${footFor(f)}</div>`;
}
$("#boutBody").onclick = onBout;
$("#boutBack").onclick = () => { $("#boutOv").hidden = true; boutF = null; };

/* ---------- chat: opens as soon as you both said fight ---------- */
let chatF = null;
function sysText(m, f){
  const t = byId(f.opp), who = m.who === "me" ? "You" : esc(t.name);
  if (m.k === "match") return "🥊 I vil begge gerne slås. Nu skal I vælge tid og sted";
  if (m.k === "prop") return `${who} proposed ${sum(m.when, m.place)}`;
  if (m.k === "book") return `✓ It's on: ${sum(m.when, m.place)}`;
  if (m.k === "decline") return `${who} rejected the proposal`;
  return esc(m.text || "");
}
function openChat(f){
  chatF = f; f.unread = 0; refresh(); const t = byId(f.opp);
  $("#chatWho").innerHTML = `<button class="ava" id="chatAva" aria-label="Open your poster">${poster(t, true)}</button><div><b>${esc(t.name)}</b><small>“${esc(t.nick)}”</small></div>`;
  $("#chatAva").onclick = () => openBout(chatF);
  renderCtx(); renderChat(); $("#chat").hidden = false;
  if (f.chat.length) api("act", { fid: f.id, act: "read" }, true).catch(() => {});
}
/* The chat context: a small version of your poster, pinned on top of the conversation. */
function renderCtx(){ $("#chatCtx").innerHTML = `<div class="ctx-fp">${fightPoster(chatF)}</div>`; }
$("#chatCtx").onclick = () => openBout(chatF);
function renderChat(){
  const box = $("#chatMsgs"), stick = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
  box.innerHTML = chatF.chat.map(m => m.by === "sys" ? `<div class="msg sys">${sysText(m, chatF)}</div>` : `<div class="msg ${m.by}">${esc(m.text)}</div>`).join("");
  if (stick || !renderChat.once) box.scrollTop = box.scrollHeight; renderChat.once = true;
}
async function sendChat(){
  const v = $("#chatIn").value.trim(); if (!v || !chatF) return;
  const f = chatF; $("#chatIn").value = "";
  f.chat.push({ by: "me", text: v, t: Date.now() }); renderChat(); $("#chatMsgs").scrollTop = 1e9;
  try { await api("act", { fid: f.id, act: "say", text: v }); await sync(); } catch { $("#chatIn").value = v; }
}
function renderChatList(){
  const last = f => (f.chat.at(-1) || {}).t || f.created;
  const fs = [...S.fights].sort((x, y) => last(y) - last(x));
  $("#chatList").innerHTML = fs.length ? fs.map(f => {
    const t = byId(f.opp), m = f.chat.at(-1);
    const line = !m ? "Say hi" : m.by === "sys" ? sysText(m, f) : (m.by === "me" ? "You: " : "") + esc(m.text);
    return `<button class="crow ${f.unread ? "new" : ""}" data-id="${f.id}"><div class="ava">${poster(t, true)}</div>
      <div class="mid"><b>${esc(t.name)} <span style="color:var(--paper-dim);font-weight:600;font-size:13px">“${esc(t.nick)}”</span></b>
      <small>${line}</small></div>
      ${f.unread ? `<span class="unread">${f.unread}</span>` : ""}</button>`;
  }).join("") : `<div class="nothing">No chats yet.<br>When you both say fight, the chat opens.</div>`;
}
$("#chatList").onclick = e => { const r = e.target.closest(".crow"); if (r) openChat(S.fights.find(f => f.id === r.dataset.id)); };
$("#chatSend").onclick = sendChat;
$("#chatIn").onkeydown = e => { if (e.key === "Enter") sendChat(); };
$("#chatBack").onclick = () => { $("#chat").hidden = true; chatF = null; renderChat.once = false; refresh(); };

/* ---------- fight filters (who shows up in Swipe) ---------- */
const genderOf = r => r.g === "f" ? "f" : "m";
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
function newChallenge(){ return { id: "draft", kind: "challenge", d: { when: null, place: null } }; }
function openChallenge(){ S.chal = S.chal && S.chal.id === "draft" ? S.chal : newChallenge(); renderChallenge(); }
function renderChallenge(){
  if (!S.chal) S.chal = newChallenge();
  const c = S.chal, ready = c.d.when && c.d.place;
  $("#chalBody").innerHTML = `<div class="bout chal">${fightPoster(c, { name: "???", nick: "" })}</div>
    <p class="chal-sub">Your poster, with an empty corner for your friend. Pick a time and a place, then send the link.</p>
    <button class="cta" id="chalSend" ${ready ? "" : "disabled"}>${ready ? "🔗 Send challenge link" : "Add a time and a place first"}</button>`;
  renderSent();
  $("#chalSend").onclick = async () => {
    $("#chalSend").disabled = true;
    if (c.d.when < Date.now()) { toast("That time has passed. Pick a later one."); return renderChallenge(); }
    try {
      const r = await api("chalNew", { when: c.d.when, place: c.d.place });
      S.chal = null; save(); await sync();
      openChallenge(); $("#vChallenge .list").scrollTop = 0;
      shareChallenge(S.challenges.find(x => x.id === r.id));
    } catch { renderChallenge(); }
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
$("#chalSent").onclick = async e => {
  const act = e.target.closest("[data-act]"); if (!act) return;
  const c = S.challenges.find(x => x.id === act.closest(".bout").dataset.cid); if (!c) return;
  if (act.dataset.act === "reshare") shareChallenge(c);
  if (act.dataset.act === "withdraw") { try { await api("chalDel", { id: c.id }); await sync(); toast("Challenge withdrawn."); } catch {} }
};

function tintedThumb(src){
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const W = 300, H = 400, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const x = cv.getContext("2d"), s = Math.max(W / img.width, H / img.height);
      x.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 3, img.width * s, img.height * s);
      const d = x.getImageData(0, 0, W, H), p = d.data;
      const pal = [[74, 6, 12], [158, 24, 34], [226, 76, 70], [248, 178, 164]];   // crimson duotone, like the poster filter
      for (let i = 0; i < p.length; i += 4) { const l = (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) / 255, c = pal[Math.min(3, Math.floor(l * 4))]; p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; }
      x.putImageData(d, 0, 0);
      res(cv.toDataURL("image/jpeg", .7));
    };
    img.onerror = () => res("");
    img.src = src;
  });
}

/* "fredag 26. december kl. 19:00" */
function daWhen(t){
  const d = new Date(t), D = ["søndag","mandag","tirsdag","onsdag","torsdag","fredag","lørdag"], M = ["januar","februar","marts","april","maj","juni","juli","august","september","oktober","november","december"];
  return `${D[d.getDay()]} ${d.getDate()}. ${M[d.getMonth()]} kl. ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

async function shareChallenge(c){
  if (!c) return;
  const title = `${S.me.name} vs dig`;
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

/* Opening someone's challenge link (/vs/<id> sends you to /#c=<id>) */
(function readIncoming(){
  const m = location.hash.match(/^#c=([\w-]+)/);
  if (m) { localStorage.setItem("fc-incoming", m[1]); history.replaceState(null, "", location.pathname + location.search); }
})();
async function showIncoming(){
  const id = localStorage.getItem("fc-incoming"); if (!id || !S.me) return false;
  let c;
  try { c = await api("chal", { id }, true); } catch (e) { localStorage.removeItem("fc-incoming"); toast("That challenge was withdrawn."); return false; }
  if (c.by.id === S.me.id) { localStorage.removeItem("fc-incoming"); toast("That's your own challenge link. Send it to a friend."); return false; }
  const by = withImg(c.by), done = () => { localStorage.removeItem("fc-incoming"); $("#invite").hidden = true; };
  if (c.taken && !S.fights.some(f => f.opp === by.id)) { done(); toast("Someone else already took that challenge."); return false; }
  if (S.fights.some(f => f.opp === by.id && (f.booked || c.taken))) { done(); return false; }
  $("#inviteBody").innerHTML = `<div class="kicker">YOU'VE BEEN CHALLENGED</div>
    <h1>${esc(by.name).toUpperCase()}<br><span>VS DIG</span></h1>
    <div class="inv-poster">${poster(by)}</div>
    <p><b>${esc(by.name)}</b> aka “${esc(by.nick)}” · ${CLASSES[by.wc] ? CLASSES[by.wc].name : ""}<br>${sum(c.when, c.place)}</p>
    <button class="cta" id="invYes">Accept the fight</button>
    <div class="row2"><button class="ghost" id="invNew">Propose new time</button><button class="ghost" id="invNo">Not now</button></div>`;
  const take = async accept => {
    try { const r = await api("chalTake", { id, accept }); done(); myMatches.add(r.fid); await sync(); return S.fights.find(f => f.id === r.fid); } catch { return null; }
  };
  $("#invYes").onclick = async () => { const f = await take(true); if (f) { openChat(f); toast("🥊 It's on. Say hi."); } };
  $("#invNew").onclick = async () => { const f = await take(false); if (f && f.prop) { f.d = { when: f.prop.when, place: f.prop.place, counter: true }; f.theirs = f.prop; f.prop = null; save(); openBout(f); openTime(f); } };
  $("#invNo").onclick = done;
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
  if (!f.calMe) act(f, "cal");
}

/* =========================================================
   YOUR PROFILE
   ========================================================= */
function renderProfile(){
  const me = S.me;
  $("#profPreview").innerHTML = cardHTML(me).replace('class="card"', 'class="card mine"');
  $("#pName").value = me.name; $("#pAka").value = me.nick;
  $("#pEmail").value = me.email || ""; $("#pMail").checked = !!me.mail;
  $("#pKg").value = me.kg; paintRange($("#pKg")); $("#pKgNum").textContent = me.kg; $("#pWc").textContent = CLASSES[me.wc].name.toUpperCase();
}
let savedT;
async function saveProfile(patch, msg){
  try { await api("profile", patch); await sync(); renderProfile(); renderDeck(); $("#saved").textContent = "Saved ✓"; clearTimeout(savedT); savedT = setTimeout(() => $("#saved").textContent = "", 1400); if (msg) toast(msg); }
  catch { renderProfile(); }
}
$("#pName").onchange = e => { if (e.target.value.trim()) saveProfile({ name: e.target.value.trim() }); };
$("#pAka").onchange = e => { if (e.target.value.trim()) saveProfile({ nick: e.target.value.trim() }); };
$("#pKg").oninput = e => { const kg = +e.target.value; paintRange(e.target); $("#pKgNum").textContent = kg; $("#pWc").textContent = CLASSES[classFor(kg)].name.toUpperCase(); };
$("#pKg").onchange = e => saveProfile({ kg: +e.target.value });
$("#pEmail").onchange = e => { const v = e.target.value.trim(); if (v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return toast("That doesn't look like an e-mail address."); saveProfile({ email: v, mail: v ? true : S.me.mail }); };
$("#pMail").onchange = e => { if (e.target.checked && !S.me.email) { e.target.checked = false; $("#pEmail").focus(); return toast("Add your e-mail first."); } saveProfile({ mail: e.target.checked }); };
$("#profPhoto").onclick = async () => { openSheet("#sheetCam"); await startCam($("#camVideo2"), $("#camHint2")); };
$("#shutter2").onclick = async () => { const d = snap($("#camVideo2")); if (d) { closeSheets(); saveProfile({ img: d, thumb: await tintedThumb(d) }, "New fight face saved."); } };
$("#camCancel").onclick = closeSheets;

/* ---------- misc ---------- */
let tt;
function toast(msg){ const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 3000); }
document.addEventListener("keydown", e => {
  if (!$("#ob").hidden || !$("#login").hidden || !$("#chat").hidden || !$("#boutOv").hidden || !$("#invite").hidden || document.querySelector(".sheet.on") || e.target.matches("input")) return;
  if ($("#match").classList.contains("on")) { if (e.key === "Escape") $("#match").classList.remove("on"); return; }
  if (!$("#vSwipe").classList.contains("on")) return;
  if (e.key === "ArrowRight") decide(true);
  if (e.key === "ArrowLeft") decide(false);
});

/* Boot: the splash's "Enter arena" leads into the app if you're logged in, otherwise into onboarding (or log in). */
stats();
async function afterSplash(){
  if (isOver()) return selfDestruct();
  if (TOKEN) { try { await sync(true); return startApp(); } catch (e) { if (TOKEN) { toast("Couldn't reach the club. Try again."); return; } } }
  if (localStorage.getItem("fc-was-in")) return showLogin();
  startOnboarding();
}
function showLogin(){ hidePasswords(); $("#ob").hidden = true; $("#login").hidden = false; $("#lgName").value = ""; $("#lgPw").value = ""; $("#lgErr").textContent = ""; }
async function tryLogin(){
  try {
    const r = await api("login", { name: $("#lgName").value, pw: $("#lgPw").value }, true);
    setToken(r.token); await sync(true);
  } catch (e) {
    $("#lgErr").textContent = String(e.message).startsWith("Wrong") || String(e.message).startsWith("Type") ? e.message : "Couldn't log in. Try again.";
    $("#login").animate([{transform:"translateX(0)"},{transform:"translateX(-10px)"},{transform:"translateX(10px)"},{transform:"translateX(0)"}],{duration:300}); return;
  }
  $("#login").hidden = true; $("#lgPw").value = ""; $("#lgErr").textContent = ""; startApp();
  toast(`Welcome back, ${S.me.nick}.`);
}
$("#lgGo").onclick = tryLogin;
$("#lgPw").onkeydown = e => { if (e.key === "Enter") tryLogin(); };
$("#lgName").onkeydown = e => { if (e.key === "Enter") $("#lgPw").focus(); };
$("#lgNew").onclick = () => { $("#login").hidden = true; startOnboarding(); };
$("#obLogin").onclick = () => { stopCam(); showLogin(); };
$("#logout").onclick = async () => {
  await api("logout", null, true).catch(() => {});
  setToken(null); clearInterval(pollT); localStorage.setItem("fc-was-in", "1");
  S = fresh(); $("#topbar").hidden = true; $("#nav").hidden = true;
  document.querySelectorAll(".view").forEach(v => v.classList.remove("on"));
  showLogin();
};
