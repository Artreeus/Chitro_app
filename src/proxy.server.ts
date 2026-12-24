import { NextResponse, type NextRequest } from "next/server";
import { door, tell } from "@/lib/security/door";

/** Runs before every page and API request. Built files never change and are left alone. */
export const config = { matcher: ["/((?!_next/|player/|icons/|media/|og/|stills/).*)"] };

export function proxy(req: NextRequest) {
  const got = door(req.method, req.nextUrl.href, req.headers);
  if (got.stop) return got.stop;
  const res = NextResponse.next();
  if (got.api) tell(res.headers, got.verdict);
  return res;
}
