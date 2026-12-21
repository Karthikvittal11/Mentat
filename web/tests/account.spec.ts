import { test, expect } from "@playwright/test";

// Run only with a disposable confirmed test user from a non-production project.
test("verified sign-in, private task lifecycle and logout", async ({
  page,
  context,
}) => {
  const email = process.env.TEST_ACCOUNT_EMAIL;
  const password = process.env.TEST_ACCOUNT_PASSWORD;
  test.skip(!email || !password, "Requires a disposable Supabase test user");
  test.setTimeout(150000);
  const label = "Test task " + Date.now();
  await page.goto("/login");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password", { exact: true }).fill(password!);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 30000 });
  const cookie = (await context.cookies()).find((c) =>
    c.name.includes("auth-token"),
  );
  expect(cookie?.httpOnly).toBe(true);
  await page.getByText("New task").click();
  await page.getByLabel("Task name").fill(label);
  await page.getByRole("dialog").getByText("Add task").click();
  const row = page.getByRole("checkbox", { name: label });
  await expect(row).toBeVisible({ timeout: 15000 });
  await row.click();
  await expect(row).toHaveAttribute("aria-checked", "true", { timeout: 15000 });
  await page.reload();
  await expect(row).toHaveAttribute("aria-checked", "true");
  await page.getByText(label, { exact: true }).click();
  await page.getByLabel("Task name").fill(label + " updated");
  await page.getByText("Save changes").click();
  await page.getByText(label + " updated", { exact: true }).click();
  await page.getByText("Delete", { exact: true }).click();
  await page.getByRole("button", { name: "Delete task" }).click();
  await expect(row).toHaveCount(0, { timeout: 15000 });
  await page.reload();
  await expect(row).toHaveCount(0);
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login\?message=logout/, { timeout: 20000 });
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
});
