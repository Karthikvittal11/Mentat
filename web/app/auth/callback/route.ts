import { NextResponse, type NextRequest } from "next/server";
import { client, configured, origin } from "../../lib/supabase";
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  let path = "/login?message=expired";
  if (configured() && code) {
    const db = await client(true);
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error)
      path =
        params.get("flow") === "recovery" ? "/reset-password" : "/dashboard";
  }
  return NextResponse.redirect(new URL(path, origin()), {
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
