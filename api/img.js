/* Boxer photos: /img/<id>?v=<version> (the full photo) and /img/<id>?t=1 (the small tinted one used in link previews). */
const { cmd } = require("./_db.js");
module.exports = async (req, res) => {
  try {
    const url = new URL(req.url, "http://x"), id = String(url.searchParams.get("id") || "").replace(/[^\w-]/g, "");
    const b64 = id && await cmd("GET", (url.searchParams.get("t") ? "thumb:" : "img:") + id);
    if (!b64) { res.statusCode = 404; return res.end("No photo"); }
    res.writeHead(200, { "content-type": "image/jpeg", "cache-control": url.searchParams.get("v") ? "public, max-age=31536000, immutable" : "public, max-age=60" });
    res.end(Buffer.from(b64, "base64"));
  } catch { res.statusCode = 500; res.end("Error"); }
};
