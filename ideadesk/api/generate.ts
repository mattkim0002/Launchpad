import type { VercelRequest, VercelResponse } from "@vercel/node";

/* ------------------------------------------------------------------ */
/*  /api/generate — server-side proxy to the Anthropic Messages API.   */
/*  Keeps ANTHROPIC_API_KEY out of the browser. The client sends a     */
/*  prompt; we forward it and return the raw Anthropic response so the */
/*  client can read `data.content`.                                    */
/* ------------------------------------------------------------------ */

const MODEL = "claude-sonnet-4-6";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { prompt, maxTokens } = req.body || {};
  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "Missing required field: prompt" });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res
      .status(500)
      .json({ error: "Server is missing ANTHROPIC_API_KEY." });
  }

  // Clamp to a sane range; dossiers need more headroom than feed batches.
  const max_tokens = Math.min(Math.max(Number(maxTokens) || 1500, 256), 4096);

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      console.error("Anthropic error:", response.status, errText);
      return res.status(502).json({ error: "AI service error. Please try again." });
    }

    const data = await response.json();
    return res.status(200).json(data);
  } catch (error) {
    console.error("Handler error:", error);
    return res.status(500).json({ error: "Internal server error." });
  }
}
