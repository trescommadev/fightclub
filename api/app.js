/* FightClub API. Every call: POST /api/app?op=<name> with a JSON body; the session token is in the x-token header. */
const crypto = require("crypto");
const { cmd, pipe, json } = require("./_db.js");

const MAX = 100;
const CLOSES = Date.UTC(2027, 0, 1, 9, 0, 0);          // 1 January 2027 10:00 in Copenhagen
const KEEP_MSGS = 300;
const CLASS_MAX = [51, 54, 57, 60, 67, 75, 80, 90, 999];
const classFor = kg => CLASS_MAX.findIndex(m => kg <= m);

class Fail extends Error { constructor(code, msg){ super(msg); this.code = code; } }
const need = (ok, msg, code = 400) => { if (!ok) throw new Fail(code, msg); };
const rid = n => crypto.randomBytes(n).toString("base64url");
const clean = (s, n) => String(s || "").replace(/\s+/g, " ").trim().slice(0, n);

function hashPw(pw){ const salt = rid(12); return salt + ":" + crypto.scryptSync(String(pw), salt, 32).toString("base64url"); }
function checkPw(pw, stored){
  if (!stored) return false;
  const [salt, h] = stored.split(":"), a = Buffer.from(h, "base64url"), b = crypto.scryptSync(String(pw), salt, 32);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const b64img = (d, max) => {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(d || ""));
  need(m, "Photo missing."); need(m[1].length < max, "Photo is too big.");
  return m[1];
};
const place = p => { need(p && p.name, "Pick a place."); return { name: clean(p.name, 60), lat: +(+p.lat).toFixed(5), lng: +(+p.lng).toFixed(5) }; };
const when = t => { t = +t; need(t > Date.now() - 60000 && t < CLOSES, "Pick a time before the club closes."); return t; };

/* ---------- users ---------- */
async function me(req){
  const tok = req.headers["x-token"]; need(tok, "Log in first.", 401);
  const uid = await cmd("GET", "tok:" + tok); need(uid, "Log in again.", 401);
  const u = json(await cmd("GET", "u:" + uid)); need(u, "Log in again.", 401);
  return u;
}
const bump = (...uids) => uids.map(u => ["INCR", "ver:" + u]);
async function profiles(ids){
  if (!ids.length) return [];
  return (await cmd("MGET", ...ids.map(i => "u:" + i))).map(json).filter(Boolean);
}

async function signup(b){
  const name = clean(b.name, 16), nick = clean(b.nick, 22), kg = Math.round(+b.kg);
  need(name && nick, "Add your name and your AKA."); need(String(b.pw || "").length >= 4, "Password needs 4 characters or more.");
  need(kg >= 40 && kg <= 160, "Check your weight."); need(b.g === "f" || b.g === "m", "Pick a gender.");
  const img = b64img(b.img, 400000), thumb = b64img(b.thumb, 120000);
  need(await cmd("SCARD", "users") < MAX, "The club is full.", 403);
  const id = rid(6), tok = rid(24);
  const u = { id, name, nick, kg, wc: classFor(kg), g: b.g, v: 1, joined: Date.now() };
  await pipe([["SET", "u:" + id, JSON.stringify(u)], ["SET", "pw:" + id, hashPw(b.pw)], ["SET", "img:" + id, img], ["SET", "thumb:" + id, thumb],
    ["SADD", "users", id], ["SET", "tok:" + tok, id], ["INCR", "ver:all"]]);
  return { token: tok };
}
async function login(b){
  const name = clean(b.name, 16).toLowerCase(); need(name && b.pw, "Type your name and password.");
  const ids = await cmd("SMEMBERS", "users");
  const us = (await profiles(ids)).filter(u => u.name.toLowerCase() === name);
  const pws = us.length ? await cmd("MGET", ...us.map(u => "pw:" + u.id)) : [];
  const u = us.find((x, i) => checkPw(b.pw, pws[i]));
  need(u, "Wrong name or password. Try again, champ.", 401);
  const tok = rid(24); await cmd("SET", "tok:" + tok, u.id);
  return { token: tok };
}
async function profile(u, b){
  const p = { ...u };
  if (b.name !== undefined) { p.name = clean(b.name, 16) || u.name; }
  if (b.nick !== undefined) { p.nick = clean(b.nick, 22) || u.nick; }
  if (b.kg !== undefined) { const kg = Math.round(+b.kg); need(kg >= 40 && kg <= 160, "Check your weight."); p.kg = kg; p.wc = classFor(kg); }
  const cmds = [];
  if (b.img) { cmds.push(["SET", "img:" + u.id, b64img(b.img, 400000)], ["SET", "thumb:" + u.id, b64img(b.thumb, 120000)]); p.v = (u.v || 1) + 1; }
  const opps = (await myFights(u.id)).map(f => f.a === u.id ? f.b : f.a);
  await pipe([...cmds, ["SET", "u:" + u.id, JSON.stringify(p)], ["INCR", "ver:all"], ...bump(u.id, ...opps)]);
  return {};
}

/* ---------- fights ---------- */
const sys = (k, x = {}) => JSON.stringify({ by: "sys", k, ...x, t: Date.now() });
async function myFights(uid){
  const ids = await cmd("SMEMBERS", "fl:" + uid);
  return ids.length ? (await cmd("MGET", ...ids.map(i => "f:" + i))).map(json).filter(Boolean) : [];
}
async function fight(u, fid){
  const f = json(await cmd("GET", "f:" + fid)); need(f && (f.a === u.id || f.b === u.id), "That fight doesn't exist.", 404);
  return f;
}
const opp = (f, uid) => f.a === uid ? f.b : f.a;
async function makeFight(a, b, extra = {}){
  const pair = "pair:" + [a, b].sort().join(":");
  const have = await cmd("GET", pair);
  if (have) { const f = json(await cmd("GET", "f:" + have)); if (f) return { f, isNew: false }; }
  const f = { id: rid(6), a, b, created: Date.now(), prop: null, booked: false, cal: {}, rounds: 0, ...extra };
  await pipe([["SET", "f:" + f.id, JSON.stringify(f)], ["SET", pair, f.id], ["SADD", "fl:" + a, f.id], ["SADD", "fl:" + b, f.id],
    ["RPUSH", "m:" + f.id, sys("match")], ...bump(a, b)]);
  return { f, isNew: true };
}
async function saveFight(f, ...extra){ await pipe([["SET", "f:" + f.id, JSON.stringify(f)], ...extra, ...bump(f.a, f.b)]); }
const book = f => { f.booked = true; f.when = f.prop.when; f.place = f.prop.place; f.prop = null; f.declinedBy = null; };

async function swipe(u, b){
  const to = String(b.to || ""); need(to && to !== u.id, "Who?");
  need(await cmd("SISMEMBER", "users", to), "That boxer left the club.", 404);
  const [, , likesMe] = await pipe([["SADD", "seen:" + u.id, to], b.right ? ["SADD", "like:" + u.id, to] : ["SREM", "like:" + u.id, to], ["SISMEMBER", "like:" + to, u.id]]);
  if (b.right && likesMe) { const { f } = await makeFight(u.id, to); return { match: f.id }; }
  return {};
}
async function act(u, b){
  const f = await fight(u, b.fid), o = opp(f, u.id), a = b.act;
  if (a === "propose") {
    need(!f.booked, "This fight is already booked.");
    f.prop = { when: when(b.when), place: place(b.place), by: u.id }; f.rounds = (f.rounds || 0) + 1; f.declinedBy = null;
    return saveFight(f, ["RPUSH", "m:" + f.id, sys("prop", { who: u.id, when: f.prop.when, place: f.prop.place })]);
  }
  if (a === "withdraw") { need(f.prop && f.prop.by === u.id, "Nothing to withdraw."); f.prop = null; return saveFight(f); }
  if (a === "accept") {
    need(f.prop && f.prop.by === o, "There's no proposal to accept."); book(f);
    return saveFight(f, ["RPUSH", "m:" + f.id, sys("book", { when: f.when, place: f.place })]);
  }
  if (a === "decline") {
    need(f.prop && f.prop.by === o, "There's no proposal to reject."); f.prop = null; f.declinedBy = u.id;
    return saveFight(f, ["RPUSH", "m:" + f.id, sys("decline", { who: u.id })]);
  }
  if (a === "cal") { need(f.booked, "Not booked yet."); f.cal = { ...f.cal, [u.id]: true }; return saveFight(f); }
  if (a === "say") {
    const text = clean(b.text, 500); need(text, "Say something.");
    const [n] = await pipe([["RPUSH", "m:" + f.id, JSON.stringify({ by: u.id, text, t: Date.now() })], ["LTRIM", "m:" + f.id, -KEEP_MSGS, -1], ...bump(f.a, f.b)]);
    await cmd("SET", `rd:${f.id}:${u.id}`, Math.min(n, KEEP_MSGS));
    return {};
  }
  if (a === "read") { await cmd("SET", `rd:${f.id}:${u.id}`, await cmd("LLEN", "m:" + f.id)); return {}; }
  need(false, "Unknown action.");
}

/* ---------- challenge a friend ---------- */
async function chalNew(u, b){
  const c = { id: rid(5), by: u.id, when: b.when ? when(b.when) : null, place: b.place ? place(b.place) : null, created: Date.now(), taken: null };
  await pipe([["SET", "c:" + c.id, JSON.stringify(c)], ["SADD", "cl:" + u.id, c.id], ...bump(u.id)]);
  return { id: c.id };
}
async function chalDel(u, b){
  const c = json(await cmd("GET", "c:" + b.id)); need(c && c.by === u.id, "Not your challenge.", 404);
  await pipe([["DEL", "c:" + c.id], ["SREM", "cl:" + u.id, c.id], ...bump(u.id)]); return {};
}
async function chalGet(b){
  const c = json(await cmd("GET", "c:" + String(b.id || ""))); need(c, "This challenge was withdrawn.", 404);
  const [by] = await profiles([c.by]); need(by, "The challenger left the club.", 404);
  return { id: c.id, when: c.when, place: c.place, taken: !!c.taken, by: { id: by.id, name: by.name, nick: by.nick, wc: by.wc, v: by.v } };
}
async function chalTake(u, b){
  const c = json(await cmd("GET", "c:" + String(b.id || ""))); need(c, "This challenge was withdrawn.", 404);
  need(c.by !== u.id, "That's your own challenge. Send it to a friend.");
  need(!c.taken || c.taken === u.id, "Someone else already took this challenge.", 409);
  const { f } = await makeFight(c.by, u.id, { chal: c.id });
  if (!f.booked && c.when && c.place) {
    f.prop = { when: c.when, place: c.place, by: c.by }; f.rounds = (f.rounds || 0) + 1;
    const msgs = [["RPUSH", "m:" + f.id, sys("prop", { who: c.by, when: c.when, place: c.place })]];
    if (b.accept && c.when > Date.now()) { book(f); msgs.push(["RPUSH", "m:" + f.id, sys("book", { when: f.when, place: f.place })]); }
    await saveFight(f, ...msgs);
  }
  c.taken = u.id; c.fid = f.id;
  await pipe([["SET", "c:" + c.id, JSON.stringify(c)], ["SREM", "cl:" + c.by, c.id], ...bump(c.by, u.id)]);
  return { fid: f.id };
}

/* Leave the club: your profile, photo, fights and chats are deleted. */
async function leave(u){
  const fs = await myFights(u.id), cids = await cmd("SMEMBERS", "cl:" + u.id);
  const cmds = [];
  for (const f of fs) {
    const o = opp(f, u.id);
    cmds.push(["DEL", "f:" + f.id, "m:" + f.id, `rd:${f.id}:${f.a}`, `rd:${f.id}:${f.b}`, "pair:" + [f.a, f.b].sort().join(":")], ["SREM", "fl:" + o, f.id], ["INCR", "ver:" + o]);
  }
  for (const c of cids) cmds.push(["DEL", "c:" + c]);
  const ids = await cmd("SMEMBERS", "users");
  for (const i of ids) if (i !== u.id) cmds.push(["SREM", "like:" + i, u.id], ["SREM", "seen:" + i, u.id]);
  cmds.push(["DEL", "u:" + u.id, "pw:" + u.id, "img:" + u.id, "thumb:" + u.id, "fl:" + u.id, "cl:" + u.id, "like:" + u.id, "seen:" + u.id, "ver:" + u.id],
    ["SREM", "users", u.id], ["INCR", "ver:all"]);
  await pipe(cmds);
  return {};
}

/* ---------- everything the app shows, in one call ---------- */
async function sync(u){
  const [ids, seen, fids, cids, ver, verAll] = await pipe([["SMEMBERS", "users"], ["SMEMBERS", "seen:" + u.id], ["SMEMBERS", "fl:" + u.id],
    ["SMEMBERS", "cl:" + u.id], ["GET", "ver:" + u.id], ["GET", "ver:all"]]);
  const fs = fids.length ? (await cmd("MGET", ...fids.map(i => "f:" + i))).map(json).filter(Boolean) : [];
  const cs = cids.length ? (await cmd("MGET", ...cids.map(i => "c:" + i))).map(json).filter(Boolean) : [];
  const per = fs.length ? await pipe(fs.flatMap(f => [["LRANGE", "m:" + f.id, 0, -1], ["GET", `rd:${f.id}:${u.id}`]])) : [];
  const people = (await profiles(ids)).filter(p => p.id !== u.id);
  const who = x => x === u.id ? "me" : x === "sys" ? "sys" : "them";
  return {
    me: u, members: ids.length, max: MAX, ver: +ver || 0, verAll: +verAll || 0,
    people, seen,
    fights: fs.map((f, i) => {
      const o = opp(f, u.id), msgs = per[i * 2].map(json).filter(Boolean), rd = +per[i * 2 + 1] || 0;
      return {
        id: f.id, opp: o, created: f.created, rounds: f.rounds || 0, booked: !!f.booked, when: f.when || null, place: f.place || null,
        prop: f.prop ? { when: f.prop.when, place: f.prop.place, by: who(f.prop.by) } : null,
        declined: f.declinedBy === o, calMe: !!(f.cal || {})[u.id], calThem: !!(f.cal || {})[o],
        chat: msgs.map(m => ({ ...m, by: who(m.by), who: m.who ? who(m.who) : undefined })),
        unread: Math.max(0, msgs.filter((m, j) => j >= rd && m.by === o).length),
      };
    }).sort((x, y) => y.created - x.created),
    challenges: cs.map(c => ({ id: c.id, when: c.when, place: c.place, sentAt: c.created })).sort((x, y) => y.sentAt - x.sentAt),
  };
}

/* After 1 January 2027 10:00 the club deletes everything, once, and answers every call with "over". */
async function closed(){
  if (Date.now() < CLOSES) return false;
  if (!(await cmd("GET", "wiped"))) { await cmd("FLUSHDB"); await cmd("SET", "wiped", "1"); }
  return true;
}

module.exports = async (req, res) => {
  const send = (code, body) => { res.writeHead(code, { "content-type": "application/json", "cache-control": "no-store" }); res.end(JSON.stringify(body)); };
  try {
    const op = new URL(req.url, "http://x").searchParams.get("op");
    const b = typeof req.body === "object" && req.body ? req.body : {};
    if (await closed()) return send(410, { over: true });
    if (op === "stats") return send(200, { members: await cmd("SCARD", "users"), max: MAX });
    need(req.method === "POST", "Use POST.", 405);
    if (op === "signup") return send(200, await signup(b));
    if (op === "login") return send(200, await login(b));
    if (op === "chal") return send(200, await chalGet(b));
    const u = await me(req);
    if (op === "ping") { const [v, a] = await cmd("MGET", "ver:" + u.id, "ver:all"); return send(200, { ver: +v || 0, verAll: +a || 0 }); }
    if (op === "sync") return send(200, await sync(u));
    if (op === "leave") { await leave(u); await cmd("DEL", "tok:" + req.headers["x-token"]); return send(200, {}); }
    if (op === "logout") { await cmd("DEL", "tok:" + req.headers["x-token"]); return send(200, {}); }
    if (op === "profile") return send(200, await profile(u, b));
    if (op === "swipe") return send(200, await swipe(u, b));
    if (op === "act") return send(200, (await act(u, b)) || {});
    if (op === "chalNew") return send(200, await chalNew(u, b));
    if (op === "chalDel") return send(200, await chalDel(u, b));
    if (op === "chalTake") return send(200, await chalTake(u, b));
    need(false, "Unknown call.", 404);
  } catch (e) {
    if (e instanceof Fail) return send(e.code, { error: e.message });
    if (e.code === 503) return send(503, { error: "The database isn't connected yet." });
    console.error(e); send(500, { error: "Something broke. Try again." });
  }
};
