import { z } from "zod";
import { LLM_MODELS } from "@/lib/cloudflare/models";
import { fail, readJson, relay, runModel, withKey } from "@/lib/cloudflare/server";

export const dynamic = "force-dynamic";

const Body = z.object({
  model: z.string(),
  messages: z.array(z.object({ role: z.enum(["system", "user", "assistant"]), content: z.string().max(60_000) })).min(1).max(8),
  maxTokens: z.number().int().min(16).max(8192),
  temperature: z.number().min(0).max(1.5).default(0.6),
  schema: z.record(z.string(), z.unknown()).optional(),
});

export const POST = (req: Request) => withKey(req, async (cred) => {
  const parsed = Body.safeParse(await readJson(req, 1_000_000));
  if (!parsed.success) return fail("bad", "The request was not valid.");
  const { model, messages, maxTokens, temperature, schema } = parsed.data;
  const spec = LLM_MODELS.find((m) => m.id === model);
  if (!spec) return fail("bad", "This model is not on the free list.");

  const body: Record<string, unknown> = { messages, temperature };
  if (spec.json === "openai") {
    body.max_completion_tokens = maxTokens;
    // Hidden reasoning would spend Neurons on text nobody sees.
    body.chat_template_kwargs = { enable_thinking: false };
    if (schema) body.response_format = { type: "json_object" };
  } else {
    body.max_tokens = maxTokens;
    if (schema && spec.json === "schema") body.response_format = { type: "json_schema", json_schema: schema };
  }
  const r = await runModel(model, cred, JSON.stringify(body), "application/json", 150_000);
  if (!r.ok) return relay(r);

  const out = (r.result ?? {}) as { response?: unknown; choices?: { message?: { content?: unknown } }[]; usage?: { prompt_tokens?: number; completion_tokens?: number } };
  const raw = out.response ?? out.choices?.[0]?.message?.content ?? "";
  const text = typeof raw === "string" ? raw : JSON.stringify(raw);
  return Response.json({ ok: true, text, tokensIn: out.usage?.prompt_tokens ?? null, tokensOut: out.usage?.completion_tokens ?? null });
});
