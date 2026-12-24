import { guard, mayUseOwnKey } from "@/lib/cloudflare/server";

export const dynamic = "force-dynamic";

/** Tells the page whether .env.local holds a key. The key itself never leaves the server. */
export async function GET(req: Request) {
  const blocked = guard(req);
  if (blocked) return blocked;
  if (!mayUseOwnKey(req)) return Response.json({ hasKey: false, hint: "" });
  const token = process.env.CLOUDFLARE_API_TOKEN?.trim() ?? "";
  const account = process.env.CLOUDFLARE_ACCOUNT_ID?.trim() ?? "";
  return Response.json({ hasKey: !!token && !!account, hint: account ? `…${account.slice(-4)}` : "" });
}
