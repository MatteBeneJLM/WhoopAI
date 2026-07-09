// Serverless (Vercel/Node) — Coach AI conversazionale.
// Usa un modello via API. Imposta UNA di queste variabili d'ambiente su Vercel:
//   OPENAI_API_KEY   -> usa OpenAI (gpt-4o-mini)
//   ANTHROPIC_API_KEY -> usa Claude (claude-3-5-haiku)
// La chiave resta lato server, non arriva mai al browser.

module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ error: "method not allowed" }); return; }
  let body = req.body; if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};
  const { question, context, history } = body;
  if (!question) { res.status(400).json({ error: "manca la domanda" }); return; }

  const system = "Sei un coach sportivo e nutrizionale esperto ma amichevole. Rispondi in italiano, in modo conciso e pratico (max ~6 frasi), basandoti sui dati WHOOP dell'atleta forniti nel contesto. Dai consigli concreti e attuabili. Ricorda che le stime (VO2max, calorie) sono indicative e non sostituiscono un medico. Non inventare dati non presenti.";
  const userMsg = "Dati atleta: " + (context || "n/d") + "\n\nDomanda: " + question;

  const OPENAI = process.env.OPENAI_API_KEY;
  const ANTHROPIC = process.env.ANTHROPIC_API_KEY;

  try {
    if (OPENAI) {
      const msgs = [{ role: "system", content: system }];
      (history || []).forEach(m => msgs.push({ role: m.role, content: m.content }));
      msgs.push({ role: "user", content: userMsg });
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + OPENAI },
        body: JSON.stringify({ model: "gpt-4o-mini", messages: msgs, max_tokens: 400, temperature: 0.6 }),
      });
      const j = await r.json();
      if (!r.ok) { res.status(502).json({ error: j.error?.message || "openai error" }); return; }
      res.status(200).json({ answer: j.choices?.[0]?.message?.content?.trim() || "" });
      return;
    }
    if (ANTHROPIC) {
      const msgs = [];
      (history || []).forEach(m => msgs.push({ role: m.role, content: m.content }));
      msgs.push({ role: "user", content: userMsg });
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": ANTHROPIC, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model: "claude-3-5-haiku-20241022", max_tokens: 400, system, messages: msgs }),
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
