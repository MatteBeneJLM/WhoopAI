// Serverless function (Vercel / Node) — proxy GET verso l'API dati WHOOP.
// Evita problemi di CORS del browser: l'app chiama /api/proxy?path=/v2/recovery
// e questa funzione inoltra la richiesta a WHOOP usando l'Authorization del client.
// Il token NON viene salvato qui: è solo inoltrato.

const API_BASE = "https://api.prod.whoop.com/developer";

module.exports = async (req, res) => {
  const auth = req.headers["authorization"];
  if (!auth) { res.status(401).json({ error: "manca Authorization" }); return; }

  let path = req.query && req.query.path;
  if (Array.isArray(path)) path = path[0];
  if (!path || !path.startsWith("/v2/")) { res.status(400).json({ error: "path non valido" }); return; }

  try {
    const r = await fetch(API_BASE + path, { headers: { Authorization: auth } });
    const text = await r.text();
    res.status(r.status);
    res.setHeader("Content-Type", "application/json");
    res.send(text);
  } catch (e) {
    res.status(502).json({ error: "upstream", detail: String(e) });
  }
};
