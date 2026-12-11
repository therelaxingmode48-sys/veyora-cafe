export type Msg = { role: "system" | "user" | "assistant"; content: string };
// OpenRouter is OpenAI-compatible. Choose the model with OPENROUTER_MODEL (default: OpenRouter's auto router).
export async function chat(messages: Msg[], maxTokens = 1200) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("AI is not configured yet: OPENROUTER_API_KEY is missing on the server.");
  const model = process.env.OPENROUTER_MODEL || "openrouter/auto";
  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", { method: "POST", signal: AbortSignal.timeout(50000),
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "https://veyora.cafe", "X-Title": "Veyora Cafe" },
    body: JSON.stringify({ model, messages, max_tokens: maxTokens }) });
  if (!r.ok) throw new Error(`AI provider error (${r.status}). ${(await r.text().catch(() => "")).slice(0, 160)}`);
  const j = await r.json(); const text = j.choices?.[0]?.message?.content; if (!text) throw new Error("The AI returned an empty answer. Try again.");
  return { text: String(text), model: String(j.model ?? model), tin: j.usage?.prompt_tokens ?? 0, tout: j.usage?.completion_tokens ?? 0 };
}
