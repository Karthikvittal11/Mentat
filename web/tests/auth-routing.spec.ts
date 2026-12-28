import { test, expect } from "@playwright/test";
import {
  callbackPath,
  flowIdFromParams,
  isVerifiedUser,
  loginRedirect,
} from "../app/lib/auth-routing";

test("recovery routing accepts query flow or exchange redirect type", () => {
  expect(callbackPath("recovery", null)).toBe("/reset-password");
  expect(callbackPath(null, "recovery")).toBe("/reset-password");
  expect(callbackPath("recovery", "signup")).toBe("/reset-password");
  expect(callbackPath("signup", null)).toBe("/dashboard");
  expect(callbackPath(null, undefined)).toBe("/dashboard");
});

test("PKCE flow id is forwarded only when present", () => {
  expect(flowIdFromParams(new URLSearchParams("flow=recovery"))).toBeUndefined();
  expect(
    flowIdFromParams(new URLSearchParams("flow=recovery&sb_flow_id=abc123")),
  ).toBe("abc123");
});

test("only confirmed non-anonymous users count as signed in", () => {
  expect(isVerifiedUser(null)).toBe(false);
  expect(isVerifiedUser({ email_confirmed_at: null })).toBe(false);
  expect(
    isVerifiedUser({ email_confirmed_at: "2026-12-29T00:00:00Z" }),
  ).toBe(true);
  expect(
    isVerifiedUser({
      email_confirmed_at: "2026-12-29T00:00:00Z",
      is_anonymous: true,
    }),
  ).toBe(false);
});

test("failed private-route auth does not bounce a signed-out visitor", () => {
  expect(loginRedirect(false)).toBe("/login");
  expect(loginRedirect(true)).toBe("/login?message=session-expired");
});
