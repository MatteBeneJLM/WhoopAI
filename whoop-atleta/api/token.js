// Serverless function (Vercel / Node) — scambio e refresh del token OAuth WHOOP.
// Il CLIENT_SECRET resta qui lato server: NON finisce mai nel browser.
//
// Variabili d'ambiente richieste (impostale nel dashboard Vercel):
//   WHOOP_CLIENT_ID
//   WHOOP_CLIENT_SECRET

const TOKEN_URL = "https://api.prod.whoop.com/oauth/oauth2/token";

module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ error: "method not allowed" }); return; }

  const CLIENT_ID = process.env.WHOOP_CLIENT_ID;
  const CLIENT_SECRET = process.env.WHOOP_CLIENT_SECRET;
  if (!CLIENT_ID || !CLIENT_SECRET) {
    res.status(500).json({ error: "WHOOP_CLIENT_ID / WHOOP_CLIENT_SECRET non configurati" });
    return;
  }

  // body può arrivare già parseato (Vercel) o come stringa
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};

  const form = new URLSearchParams();
  form.set("client_id", CLIENT_ID);
  form.set("client_secret", CLIENT_SECRET);
  form.set("grant_type", body.grant_type || "authorization_code");

  if (body.grant_type === "refresh_token") {
    form.set("refresh_token", body.refresh_token || "");
    form.set("scope", "offline");
  } else {
    form.set("code", body.code || "");
    form.set("redirect_uri", body.redirect_uri || "");
  }

  try {
    const r = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    const text = await r.text();
    res.status(r.status);
    res.setHeader("Content-Type", "application/json");
    res.send(text);
  } catch (e) {
    res.status(502).json({ error: "upstream", detail: String(e) });
  }
};
