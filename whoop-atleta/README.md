# Atleta · WHOOP

App (PWA installabile su telefono) che legge i tuoi dati WHOOP e analizza le tue
caratteristiche da atleta — VO₂max (stima), FC a riposo, HRV, qualità del sonno,
strain — confrontandole con i **range degli atleti professionisti** di calcio,
tennis ed endurance.

I dati restano sul tuo dispositivo. Il proxy serve solo per l'autenticazione WHOOP
(che richiede un *client secret* che non può stare nel browser).

---

## Cosa ti serve

1. Un account WHOOP con dispositivo attivo.
2. Un account gratuito su **WHOOP Developer** → https://developer-dashboard.whoop.com
3. Un account gratuito su **Vercel** → https://vercel.com (per pubblicare l'app con HTTPS).

---

## Passo 1 — Pubblica l'app su Vercel

L'app ha bisogno di un indirizzo HTTPS (WHOOP non accetta redirect non sicuri).

**Modo più semplice (dal sito, senza terminale):**
1. Crea un repository GitHub e caricaci questa cartella `whoop-atleta`.
2. Su Vercel: *Add New → Project → Import* del repository → *Deploy*.
3. Otterrai un URL tipo `https://mia-app.vercel.app`. Questo è l'indirizzo dell'app.

**In alternativa da terminale:**
```bash
npm i -g vercel
cd whoop-atleta
vercel        # segui le istruzioni, poi:
vercel --prod
```

## Passo 2 — Crea l'app sul WHOOP Developer Dashboard

1. Vai su https://developer-dashboard.whoop.com → **Create App**.
2. **Redirect URI**: incolla l'URL di Vercel del passo 1 (es. `https://mia-app.vercel.app`
   — deve corrispondere esattamente, senza slash finale).
3. **Scopes**: attiva `read:recovery`, `read:cycles`, `read:sleep`, `read:workout`,
   `read:profile`, `read:body_measurement`, `offline`.
4. Copia **Client ID** e **Client Secret**.

## Passo 3 — Configura le variabili d'ambiente su Vercel

Nel progetto Vercel → **Settings → Environment Variables** aggiungi:

| Nome                  | Valore                    |
|-----------------------|---------------------------|
| `WHOOP_CLIENT_ID`     | il tuo Client ID          |
| `WHOOP_CLIENT_SECRET` | il tuo Client Secret      |

Poi fai un nuovo deploy (Deployments → ⋯ → Redeploy) perché le variabili abbiano effetto.

## Passo 4 — Configura l'app e collega WHOOP

1. Apri l'URL Vercel dal telefono.
2. Tocca ⚙️ **Impostazioni** → incolla il **Client ID** → **Salva**
   (il campo "URL del proxy" lascialo vuoto: l'app è sullo stesso dominio).
3. Torna indietro → **Connetti WHOOP** → accedi e autorizza.
4. Vedrai il tuo profilo atletico con l'analisi e il confronto con i pro.

## Passo 5 — Installa sul telefono (come un'app)

- **iPhone (Safari)**: tocca *Condividi* → *Aggiungi alla schermata Home*.
- **Android (Chrome)**: menu ⋮ → *Installa app* / *Aggiungi a schermata Home*.

Si aprirà a schermo intero con la sua icona, come un'app nativa.

---

## Prova rapida senza deploy (opzionale)

Se vuoi solo dare un'occhiata: genera un `access_token` WHOOP (es. col loro tutorial
Postman), apri `index.html`, espandi *"Ho già un access token"* e incollalo.
Nota: il token scade in ~1 ora e alcune reti/browser bloccano le chiamate dirette (CORS).
La modalità completa richiede il deploy del proxy (passi sopra).

---

## Come vengono calcolate le metriche

| Metrica        | Origine dai dati WHOOP                                              |
|----------------|--------------------------------------------------------------------|
| FC a riposo    | media di `resting_heart_rate` (recovery)                           |
| HRV (RMSSD)    | media di `hrv_rmssd_milli` (recovery)                              |
| Qualità sonno  | media di `sleep_performance_percentage`                            |
| Strain medio   | media di `strain` (cicli giornalieri)                             |
| **VO₂max**     | **stima** = 15,3 × (FC max / FC riposo) — formula Uth et al. 2004  |

La VO₂max è una **stima** basata sulle frequenze cardiache (WHOOP non la misura
direttamente): utile come indicazione, non è un valore da laboratorio.

## Benchmark atleti pro (indicativi)

Range di riferimento per atleti d'élite, da letteratura sportiva:

| Sport      | VO₂max   | FC riposo | HRV (ms) |
|------------|----------|-----------|----------|
| Endurance  | 70–82    | 33–42     | 85–140   |
| Calcio     | 56–65    | 45–55     | 70–105   |
| Tennis     | 52–62    | 46–56     | 68–100   |

Sono valori indicativi (variano per età, sesso, ruolo e metodo di misura).
**Questa app non è un dispositivo medico.**

## Coach AI (opzionale)

Il pulsante **💬 Coach** apre una chat che risponde alle tue domande usando i tuoi dati.
Richiede una chiave API di un modello. Su Vercel → Settings → Environment Variables aggiungi
**una** di queste (poi Redeploy):

| Nome | Dove ottenerla | Modello usato |
|------|----------------|---------------|
| `OPENAI_API_KEY` | platform.openai.com | gpt-4o-mini (economico) |
| `ANTHROPIC_API_KEY` | console.anthropic.com | claude-3-5-haiku |

Costo tipico: pochi centesimi. Senza chiave, il resto dell'app funziona lo stesso;
solo la chat mostrerà un avviso di configurazione.

**La stessa chiave** abilita anche il **riconoscimento del pasto da foto** (scheda Dieta →
📷 Foto): la foto viene ridimensionata e inviata al modello di visione, che identifica il
piatto, stima calorie/macro e consiglia il pasto successivo. Serve `OPENAI_API_KEY`
(gpt-4o-mini) o `ANTHROPIC_API_KEY` (Claude 3 Haiku). Senza chiave, usa scrivi/detta (gratis).

## File del progetto

```
whoop-atleta/
├─ index.html        # l'app (UI + logica + grafici)
├─ manifest.json     # config PWA (installazione)
├─ sw.js             # service worker (offline / installabilità)
├─ vercel.json       # config deploy
├─ api/
│  ├─ token.js       # scambio/refresh token OAuth (usa il Client Secret)
│  └─ proxy.js       # inoltro chiamate dati a WHOOP (evita problemi CORS)
└─ icons/            # icone app
```
