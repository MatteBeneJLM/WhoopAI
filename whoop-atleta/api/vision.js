// Serverless (Vercel/Node) — riconoscimento del pasto da foto (AI di visione).
// Imposta UNA di queste variabili d'ambiente su Vercel (la stessa del Coach va bene):
//   OPENAI_API_KEY    -> usa OpenAI gpt-4o-mini (con visione)
//   ANTHROPIC_API_KEY -> usa Claude 3 Haiku (con visione)
// La chiave resta lato server, non arriva mai al browser.

module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ error: "method not allowed" }); return; }
  let body = req.body; if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};
  const { image, context } = body;
  if (!image) { res.status(400).json({ error: "manca l'immagine" }); return; }

  const system = "Sei un nutrizionista sportivo. Ti mostro la foto di un pasto. 1) Identifica i cibi principali visibili. 2) Stima in modo approssimativo calorie totali e macro (proteine/carboidrati/grassi). 3) In base ai dati dell'atleta, consiglia cosa mangiare al pasto SUCCESSIVO per bilanciare. Rispondi in italiano, conciso (max ~7 frasi), con toni pratici. Se nella foto non c'è cibo riconoscibile, dillo chiaramente. Ricorda che sono stime, non consulenza medica.";
  const userText = "Dati atleta: " + (context || "n/d") + "\nAnalizza il pasto in foto.";

  const OPENAI = process.env.OPENAI_API_KEY;
  const ANTHROPIC = process.env.ANTHROPIC_API_KEY;

  try {
    if (OPENAI) {
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + OPENAI },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          max_tokens: 450,
          messages: [
            { role: "system", content: system },
            { role: "user", content: [
              { type: "text", text: userText },
              { type: "image_url", image_url: { url: image } },
            ] },
          ],
        }),
      });
      const j = await r.json();
      if (!r.ok) { res.status(502).json({ error: j.error?.message || "openai error" }); return; }
      res.status(200).json({ answer: j.choices?.[0]?.message?.content?.trim() || "" });
      return;
    }
    if (ANTHROPIC) {
      const m = /^data:(image\/\w+);base64,(.*)$/s.exec(image) || [];
      const mediaType = m[1] || "image/jpeg";
      const data = m[2] || image;
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": ANTHROPIC, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({
          model: "claude-3-haiku-20240307",
          max_tokens: 450,
          system,
          messages: [{ role: "user", content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data } },
            { type: "text", text: userText },
          ] }],
        }),
      });
      const j = await r.json();
      if (!r.ok) { res.status(502).json({ error: j.error?.message || "anthropic error" }); return; }
      res.status(200).json({ answer: (j.content?.[0]?.text || "").trim() });
      return;
    }
    res.status(500).json({ error: "Nessuna chiave API configurata (OPENAI_API_KEY o ANTHROPIC_API_KEY)" });
  } catch (e) {
    res.status(502).json({ error: String(e) });
  }
};
