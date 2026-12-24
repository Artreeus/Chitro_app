import { z } from "zod";
import { IMAGE } from "@/lib/cloudflare/models";
import { fail, readJson, relay, runModel, withKey } from "@/lib/cloudflare/server";

export const dynamic = "force-dynamic";
const Body = z.object({ prompt: z.string().min(3).max(2048), steps: z.number().int().min(1).max(8).default(4) });

export const POST = (req: Request) => withKey(req, async (cred) => {
  const parsed = Body.safeParse(await readJson(req, 20_000));
  if (!parsed.success) return fail("bad", "Describe the picture in a few words first.");
  const r = await runModel(IMAGE.id, cred, JSON.stringify(parsed.data), "application/json", 90_000);
  if (!r.ok) return relay(r);
  const image = (r.result as { image?: string } | null)?.image;
  return image ? Response.json({ ok: true, image }) : fail("bad", "Cloudflare did not return a picture.", 502);
});
