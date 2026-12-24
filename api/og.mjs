import { ImageResponse } from "@vercel/og";

/* A challenge link carries its own data, since the app has no server storage:
   /vs/<base64url JSON>.<base64url JPEG of the challenger's tinted photo> */
const unb64u = s => Buffer.from(s, "base64url").toString("utf8");
function parse(d){
  const [json, photo] = String(d || "").split(".");
  const c = JSON.parse(unb64u(json));
  return { ...c, photo: photo ? "data:image/jpeg;base64," + photo.replace(/-/g, "+").replace(/_/g, "/") : null };
}
const DAYS = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];
const MONTHS = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];
/* "fredag 26. december kl. 19:00", in Copenhagen time */
function when(t){
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Copenhagen", weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })
    .formatToParts(new Date(t)).map(x => [x.type, x.value]));
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  return `${DAYS[wd]} ${p.day}. ${MONTHS[+p.month - 1]} kl. ${p.hour}:${p.minute}`;
}
const blurb = c => `Skal vi slås ${when(c.t)} og ${c.p.n}`;


const h = (type, style, children) => ({ type, props: { style: { display: "flex", ...style }, children } });

async function font(){
  try {
    const css = await (await fetch("https://fonts.googleapis.com/css2?family=Anton")).text();   // no user agent: the API answers with a TTF
    const src = css.match(/src: url\((.+?)\)/)?.[1];
    return src ? await (await fetch(src)).arrayBuffer() : null;
  } catch { return null; }
}

/* Link preview: the challenger's poster half vs an empty corner for the friend. */
export default async function handler(req, res){
  const url = new URL(req.url, "https://x");
  let c;
  try { c = parse(url.searchParams.get("d")); } catch { res.statusCode = 400; return res.end("Bad link"); }
  const anton = await font();
  const F = anton ? "Anton" : "sans-serif";
  const name = String(c.n || "").toUpperCase().slice(0, 16);
  const left = c.photo
    ? { type: "img", props: { src: c.photo, width: 600, height: 630, style: { width: 600, height: 630, objectFit: "cover" } } }
    : h("div", { width: 600, height: 630, background: "#9e1812" }, []);
  const tree = h("div", { width: 1200, height: 630, display: "flex", position: "relative", background: "#121010", fontFamily: F }, [
    left,
    h("div", { width: 600, height: 630, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column",
      backgroundImage: "repeating-linear-gradient(135deg,#191414 0px,#191414 22px,#231b1a 22px,#231b1a 44px)" }, [
      h("div", { width: 230, height: 230, borderRadius: 999, border: "8px dashed rgba(243,234,216,.55)", display: "flex", alignItems: "center", justifyContent: "center", color: "#f3ead8", fontSize: 170, marginTop: -60 }, "?"),
      h("div", { color: "#cfc4ae", fontSize: 34, letterSpacing: 6, marginTop: 24, display: "flex" }, "DIG?"),
    ]),
    h("div", { position: "absolute", left: 597, top: 0, width: 6, height: 630, background: "#7a0d0a" }, []),
    h("div", { position: "absolute", left: 525, top: 150, width: 150, height: 150, borderRadius: 999, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
      color: "#e8452a", fontSize: 84, boxShadow: "0 8px 30px rgba(0,0,0,.6)" }, "VS"),
    h("div", { position: "absolute", left: 0, right: 0, bottom: 0, height: 230, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", paddingBottom: 36,
      backgroundImage: "linear-gradient(rgba(10,4,3,0), rgba(10,4,3,.92) 55%)" }, [
      h("div", { color: "rgba(255,255,255,.8)", fontSize: 26, letterSpacing: 10, display: "flex" }, "FIGHTCLUB PRESENTS"),
      h("div", { color: "#fff", fontSize: 92, lineHeight: 1, display: "flex", alignItems: "center", marginTop: 6 }, [
        h("span", {}, name), h("span", { color: "#d7261e", fontSize: 54, margin: "0 22px" }, "VS"), h("span", {}, "???")]),
      h("div", { color: "#e8b23a", fontSize: 30, marginTop: 10, display: "flex" }, `${when(c.t)} · ${String(c.p?.n || "")}`),
    ]),
  ]);
  const img = new ImageResponse(tree, { width: 1200, height: 630, fonts: anton ? [{ name: "Anton", data: anton, weight: 400, style: "normal" }] : [] });
  const png = Buffer.from(await img.arrayBuffer());
  res.writeHead(200, { "content-type": "image/png", "cache-control": "public, max-age=86400" });
  res.end(png);
}
