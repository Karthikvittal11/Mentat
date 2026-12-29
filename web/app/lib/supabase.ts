import "server-only";
import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isVerifiedUser, loginRedirect } from "./auth-routing";

export function origin() {
  const site =
    process.env.SITE_URL ||
    (process.env.RENDER_EXTERNAL_URL ?? "http://localhost:3000");
  const url = new URL(site);
  if (
    url.protocol !== "https:" &&
    !["localhost", "127.0.0.1"].includes(url.hostname)
  )
    throw new Error("SITE_URL must use HTTPS");
  return url.origin;
}
export function configured() {
  return Boolean(
    process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY,
  );
}
export function serverClient(adapter: CookieMethodsServer) {
  return createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: adapter,
      cookieOptions: {
        httpOnly: true,
        sameSite: "lax",
        secure: origin().startsWith("https:"),
        path: "/",
      },
      global: {
        fetch: (url, init) => fetch(url, { ...init, cache: "no-store" }),
      },
    },
  );
}
export async function client(writable = false) {
  const jar = await cookies();
  return serverClient({
    getAll: () => jar.getAll(),
    setAll(items) {
      // Proxy refreshes cookies before read-only Server Components render.
      if (writable)
        for (const { name, value, options } of items)
          jar.set(name, value, options);
    },
  });
}
export async function requireUser(writable = false) {
  if (!configured()) redirect("/login");
  const db = await client(writable);
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user || !isVerifiedUser(user)) {
    const hadSession = (await cookies())
      .getAll()
      .some(
        ({ name }) =>
          name.includes("-auth-token") && !name.includes("-code-verifier"),
      );
    redirect(loginRedirect(hadSession));
  }
  return { db, user };
}
