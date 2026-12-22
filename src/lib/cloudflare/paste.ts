/**
 * Finds the token and the Account ID in whatever was pasted: one of them, both, two lines of a
 * settings file, or the whole curl example from Cloudflare's page.
 */
export function readKeys(text: string): { token?: string; accountId?: string } {
  const accountId = /accounts\/([a-f0-9]{32})\b/i.exec(text)?.[1] ?? /(?<![\w-])([a-f0-9]{32})(?![\w-])/i.exec(text)?.[1];
  const rest = accountId ? text.replaceAll(accountId, " ") : text;
  // Newer tokens say what they are (cfut_, cfat_). Older ones are 40 characters without a mark.
  // One that is named as a token is taken at its word, whatever its length.
  const token = /(?:token["']?\s*[=:]\s*["']?|bearer\s+)([\w-]{30,})/i.exec(rest)?.[1] ?? /(?<![\w-])(cf[a-z]{1,4}_[\w-]{20,})(?![\w-])/.exec(rest)?.[1] ?? /(?<![\w/-])([A-Za-z0-9_-]{40})(?![\w-])/.exec(rest)?.[1];
  return { ...(token ? { token } : {}), ...(accountId ? { accountId: accountId.toLowerCase() } : {}) };
}
