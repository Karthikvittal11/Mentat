import { NextResponse, type NextRequest } from "next/server";
import { configured, serverClient } from "./app/lib/supabase";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (configured()) {
    const db = serverClient({
      getAll: () => request.cookies.getAll(),
      setAll(items, headers) {
        for (const { name, value } of items) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of items)
          response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers))
          response.headers.set(key, value);
      },
    });
    await db.auth.getClaims();
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = {
  matcher: ["/dashboard/:path*", "/reset-password", "/login"],
};
