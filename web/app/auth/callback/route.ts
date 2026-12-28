import { NextResponse, type NextRequest } from "next/server";
import { client, configured, origin } from "../../lib/supabase";
import { callbackPath, flowIdFromParams } from "../../lib/auth-routing";
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  let path = params.get("error")
    ? "/login?message=oauth-cancelled"
    : "/login?message=expired";
  if (!params.get("error") && configured() && code) {
    const db = await client(true);
    const flowId = flowIdFromParams(params);
    const { data, error } = await db.auth.exchangeCodeForSession(
      code,
      flowId ? { flowId } : undefined,
    );
    if (!error) {
      const redirectType =
        data && typeof data === "object" && "redirectType" in data
          ? data.redirectType
          : null;
      path = callbackPath(params.get("flow"), redirectType);
    }
  }
  return NextResponse.redirect(new URL(path, origin()), {
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
