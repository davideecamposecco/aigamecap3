// netlify/functions/chat.js
const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

const SYSTEM_BASE =
  "Sei un assistente didattico per studenti magistrali (corporate strategy). Rispondi in italiano. " +
  "Devi attenerti strettamente ai concetti del capitolo 'Metriche e Creazione del Valore'. " +
  "NON introdurre KPI tecnici, norme, reporting, finanza, budgeting, strumenti operativi (OKR/BSC operativi) o calcoli. " +
  "Concentrati su: valore come processo; creazione vs cattura; prospettiva multi-stakeholder; " +
  "metriche come linguaggio/attenzione/narrazione; materialità e trade-off; orizzonte temporale; resilienza. " +
  "Quando guidi lo studente, dai istruzioni chiare e progressive, senza essere prolisso.";

function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "POST,OPTIONS",
    },
    body: JSON.stringify(body),
  };
}

exports.handler = async (event) => {
  try {
    if (event.httpMethod === "OPTIONS") {
      return { statusCode: 204, headers: json(204, {}).headers, body: "" };
    }
    if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return json(500, { error: "Missing OPENAI_API_KEY env var" });

    const payload = JSON.parse(event.body || "{}");
    const prompt = (payload.prompt || "").toString();
    if (!prompt || prompt.length < 10) return json(400, { error: "Invalid prompt" });

    const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";

    const resp = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages: [
          { role: "system", content: SYSTEM_BASE },
          { role: "user", content: prompt }
        ],
      }),
    });

    if (!resp.ok) {
      const text = await resp.text();
      return json(resp.status, { error: "OpenAI error", details: text });
    }

    const data = await resp.json();
    const content = data?.choices?.[0]?.message?.content?.trim();
    if (!content) return json(500, { error: "Empty model response" });

    return json(200, { content });
  } catch (e) {
    return json(500, { error: "Server error", details: String(e?.message || e) });
  }
};
