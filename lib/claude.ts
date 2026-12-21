// One place that talks to the Claude API. The answer is requested with structured output (output_config.format), so it
// comes back as JSON that matches the schema instead of prose that has to be picked apart. Current models reject a
// forced tool call (tool_choice "tool" or "any"), which is what this file used before.
type Schema = { type: "object"; properties: Record<string, unknown>; required?: string[] };

// Structured output needs additionalProperties: false on every object. Callers write plain schemas; this adds it.
function strict(s: any): any {
  if (Array.isArray(s)) return s.map(strict);
  if (!s || typeof s !== "object") return s;
  const out: any = {};
  for (const [k, v] of Object.entries(s)) out[k] = k === "properties" ? Object.fromEntries(Object.entries(v as any).map(([p, d]) => [p, strict(d)])) : strict(v);
  if (out.type === "object" && out.additionalProperties === undefined) out.additionalProperties = false;
  return out;
}

export async function claudeJson<T = any>(o: { system?: string; content: any; schema: Schema; maxTokens?: number }): Promise<{ data?: T; error?: string; status?: number }> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { error: "ANTHROPIC_API_KEY is not set in Vercel yet. See Setup.", status: 500 };
  const url = (process.env.NODE_ENV !== "production" && process.env.HUB_CLAUDE_URL) || "https://api.anthropic.com/v1/messages"; // the override is for local tests only
  const r = await fetch(url, {
    method: "POST", headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5", max_tokens: Math.max(o.maxTokens || 0, 8000), ...(o.system ? { system: o.system } : {}),
      output_config: { format: { type: "json_schema", schema: strict(o.schema) } },
      messages: [{ role: "user", content: o.content }] }),
  });
  if (!r.ok) return { error: `Claude API error ${r.status}: ${(await r.text()).slice(0, 300)}`, status: 502 };
  const out = await r.json();
  if (out.stop_reason === "refusal") return { error: "Claude declined this one. Try rewording it.", status: 502 };
  const text = (out.content || []).filter((c: any) => c.type === "text").map((c: any) => c.text || "").join("");
  try { return { data: JSON.parse(text) as T }; }
  catch {
    try { return { data: JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as T }; }
    catch { return { error: `The answer came back in a form the hub couldn't read (${out.stop_reason || "no reason given"}). Try again.`, status: 502 }; }
  }
}
