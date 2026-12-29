import { test, expect } from "@playwright/test";

// Run only against a configured non-production project with a disposable user.
const email = process.env.TEST_ACCOUNT_EMAIL;
const password = process.env.TEST_ACCOUNT_PASSWORD;

test("signed-out visitor cannot open the private dashboard", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
});

test("registration rejects mismatched passwords before creating an account", async ({
  page,
}) => {
  await page.goto("/signup");
  await page.getByLabel("Name").fill("Test User");
  await page.getByLabel("Email").fill("test@example.com");
  await page
    .getByLabel("Password", { exact: true })
    .fill("correct horse battery");
  await page.getByLabel("Confirm password").fill("different password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("The passwords don’t match.")).toBeVisible();
  await expect(page).toHaveURL(/\/signup$/);
});

test("cancelled OAuth callback returns to login with a message", async ({
  page,
}) => {
  await page.goto("/auth/callback?error=access_denied");
  await expect(page).toHaveURL(/\/login\?message=oauth-cancelled$/);
  await expect(
    page.getByText(
      "Sign-in was cancelled or couldn’t be completed. Try again or use your email.",
    ),
  ).toBeVisible();
});

test("incomplete recovery callback returns to login without looping", async ({
  page,
}) => {
  await page.goto("/auth/callback?flow=recovery");
  await expect(page).toHaveURL(/\/login\?message=expired$/);
  await expect(
    page.getByText(
      "This link expired or was opened in another browser. Request a new link.",
    ),
  ).toBeVisible();
});

test("registration accepts a valid address", async ({ page }) => {
  test.skip(!email || !password, "Requires a disposable Supabase test user");
  await page.goto("/signup");
  await page.getByLabel("Name").fill("Test User");
  await page.getByLabel("Email").fill(email!);
  await page
    .getByLabel("Password", { exact: true })
    .fill("correct horse battery");
  await page.getByLabel("Confirm password").fill("correct horse battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect
    .poll(
      async () =>
        /verify-email$/.test(page.url()) ||
        (await page.getByText(/Check your inbox/).isVisible()),
      { timeout: 30000 },
    )
    .toBe(true);
});

test("password recovery accepts a valid address", async ({ page }) => {
  test.skip(!email || !password, "Requires a disposable Supabase test user");
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(email!);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(
    page.getByText(
      "Check your inbox. If eligible, you’ll receive a password reset link.",
    ),
  ).toBeVisible({ timeout: 30000 });
});
