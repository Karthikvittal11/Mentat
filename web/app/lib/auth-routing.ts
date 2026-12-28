type SessionUser =
  | { email_confirmed_at?: string | null; is_anonymous?: boolean }
  | null
  | undefined;

export function isVerifiedUser(user: SessionUser) {
  return Boolean(user?.email_confirmed_at && !user.is_anonymous);
}

export function callbackPath(
  flow: string | null,
  redirectType?: unknown,
) {
  return flow === "recovery" || redirectType === "recovery"
    ? "/reset-password"
    : "/dashboard";
}

export function flowIdFromParams(params: URLSearchParams) {
  return params.get("sb_flow_id") || undefined;
}

export function loginRedirect(hadSession: boolean) {
  return hadSession ? "/login?message=session-expired" : "/login";
}
