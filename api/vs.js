const { when, blurb } = require("./_challenge.js");
const { cmd, json } = require("./_db.js");

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* The page a challenge link (/vs/<id>) opens. Link previews read its tags; people are sent on into the app. */
module.exports = async (req, res) => {
  const url = new URL(req.url, `https://${req.headers["x-forwarded-host"] || req.headers.host}`);
  const id = String(url.searchParams.get("id") || "").replace(/[^\w-]/g, "");
  let c = null, by = null;
  try { c = json(await cmd("GET", "c:" + id)); by = c && json(await cmd("GET", "u:" + c.by)); } catch {}
  if (!c || !by) { res.writeHead(302, { location: "/" }); return res.end(); }
  const title = `${by.name} vs dig`, desc = blurb(c), img = `${url.origin}/og/${id}?v=${by.v || 1}`;
  const html = `<!DOCTYPE html><html lang="da"><head><meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta property="og:type" content="website">
<meta property="og:site_name" content="FightClub">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:url" content="${esc(url.origin + "/vs/" + id)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(img)}">
<style>body{margin:0;background:#121010;color:#f3ead8;font:700 18px system-ui;display:grid;place-items:center;height:100vh}</style>
</head><body><p>${esc(title)}…</p>
<script>location.replace("/#c=" + ${JSON.stringify(id)});</script></body></html>`;
  res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" });
  res.end(html);
};
