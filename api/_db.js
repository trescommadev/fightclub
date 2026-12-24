/* Tiny Upstash Redis REST client (the database Vercel's "Upstash for Redis" integration connects). */
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function call(path, body){
  if (!URL_ || !TOKEN) { const e = new Error("no-db"); e.code = 503; throw e; }
  const r = await fetch(URL_.replace(/\/$/, "") + path, { method: "POST", headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error("db: " + (j.error || r.status));
  return j;
}
/* One command: cmd("GET", "key") */
const cmd = async (...args) => (await call("/", args)).result;
/* Several commands in one round trip: pipe([["GET","a"],["SMEMBERS","b"]]) -> [resultA, resultB] */
async function pipe(cmds){
  if (!cmds.length) return [];
  const out = await call("/pipeline", cmds);
  return out.map(x => { if (x.error) throw new Error("db: " + x.error); return x.result; });
}
const json = s => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
module.exports = { cmd, pipe, json, configured: () => !!(URL_ && TOKEN) };
