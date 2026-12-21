// One place that talks to the Claude API. The answer is requested as a forced tool call, so it comes back as a real
// object instead of text that has to be picked apart (and that breaks when the model adds a sentence or runs out of room).
type Schema = { type: "object"; properties: Record<string, unknown>; required?: string[] };
export async function claudeJson<T = any>(o: { system?: string; content: any; schema: Schema; maxTokens?: number }): Promise<{ data?: T; error?: string; status?: number }> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { error: "ANTHROPIC_API_KEY is not set in Vercel yet. See Setup.", status: 500 };
  const url = (process.env.NODE_ENV !== "production" && process.env.HUB_CLAUDE_URL) || "https://api.anthropic.com/v1/messages"; // the override is for local tests only
  const r = await fetch(url, {
    method: "POST", headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5", max_tokens: o.maxTokens || 2000, ...(o.system ? { system: o.system } : {}),
      tools: [{ name: "reply", description: "Give the finished answer in this exact shape.", input_schema: o.schema }], tool_choice: { type: "tool", name: "reply" },
      messages: [{ role: "user", content: o.content }] }),
  });
  if (!r.ok) return { error: `Claude API error ${r.status}: ${(await r.text()).slice(0, 300)}`, status: 502 };
  const out = await r.json();
  const call = (out.content || []).find((c: any) => c.type === "tool_use");
  if (call?.input && typeof call.input === "object") return { data: call.input as T };
  // Fallback for a plain-text reply.
  const text = (out.content || []).map((c: any) => c.text || "").join("");
  try { return { data: JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as T }; }
  catch { return { error: `The answer came back in a form the hub couldn't read (${out.stop_reason || "no reason given"}). Try again.`, status: 502 }; }
}
