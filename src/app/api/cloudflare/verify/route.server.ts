import { cloudflare, credentials, fail, guard, relay, validAccount } from "@/lib/cloudflare/server";

import { mayTryKeys } from "@/lib/security/shield";

export const dynamic = "force-dynamic";

/** Checks a token, finds its account, and confirms Workers AI access. Uses no Neurons. */
export async function POST(req: Request) {
  const blocked = guard(req);
  if (blocked) return blocked;
  const cred = credentials(req);
  if (!cred.token) return fail("no-key", "Paste an API token first.", 401);
  // Guessing keys, or testing stolen ones, stops after a few wrong ones.
  const wait = mayTryKeys(req.headers);
  if (wait) return fail("slow", "Too many wrong keys.", 429, wait);
  if (cred.accountId && !validAccount(cred.accountId)) return fail("auth", "The Account ID should be 32 letters and digits.");

  // Tokens that belong to an account are checked at a different address from personal ones.
  const accountToken = cred.token.startsWith("cfat_");
  const [status, list] = await Promise.all([
    accountToken ? (cred.accountId ? cloudflare(`/accounts/${cred.accountId}/tokens/verify`, cred) : null) : cloudflare("/user/tokens/verify", cred),
    cloudflare("/accounts?per_page=50", cred),
  ]);
  const accounts = list.ok && Array.isArray(list.result) ? (list.result as { id: string; name: string }[]).map((a) => ({ id: a.id, name: a.name })) : [];
  if (status && !status.ok && !accounts.length) {
    if (status.kind === "auth") mayTryKeys(req.headers, true);
    return relay(status);
  }
  const state = status?.ok ? (status.result as { status?: string } | null)?.status : "active";
  if (state && state !== "active") return fail("auth", `This token is ${state}.`, 401);

  const accountId = cred.accountId || accounts[0]?.id || "";
  if (!accountId) return Response.json({ ok: true, needsAccountId: true, accounts: [] });

  const ai = await cloudflare(`/accounts/${accountId}/ai/models/search?per_page=1`, { ...cred, accountId });
  if (!ai.ok) {
    if (ai.kind === "auth") return fail("auth", "The token works, but it has no Workers AI permission for this account.", 403);
    return relay(ai);
  }
  return Response.json({ ok: true, accountId, accountName: accounts.find((a) => a.id === accountId)?.name ?? "", accounts });
}
