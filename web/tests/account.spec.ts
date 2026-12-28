import { test, expect } from "@playwright/test";

// Run only with a disposable confirmed test user from a non-production project.
test("verified sign-in, private task lifecycle, profile and logout", async ({
  page,
  context,
}) => {
  const email = process.env.TEST_ACCOUNT_EMAIL;
  const password = process.env.TEST_ACCOUNT_PASSWORD;
  test.skip(!email || !password, "Requires a disposable Supabase test user");
  test.setTimeout(150000);
  const label = "Test task " + Date.now();
  const today = await page.evaluate(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  await page.goto("/login");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password", { exact: true }).fill(password!);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 30000 });
  const cookie = (await context.cookies()).find((c) =>
    c.name.includes("auth-token"),
  );
  expect(cookie?.httpOnly).toBe(true);
  await page.goto("/login?message=session-expired");
  await expect(page).toHaveURL(/\/login\?message=session-expired$/);
  await expect(
    page.getByText("Your session couldn’t be verified. Log in again."),
  ).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.getByText("New task").click();
  await page.getByLabel("Task name").fill(label);
  await page.getByLabel("Category", { exact: true }).selectOption("Study");
  await page.getByLabel("Priority", { exact: true }).selectOption("High");
  await page.getByLabel("Due date (optional)").fill(today);
  await page.getByRole("dialog").getByText("Add task").click();
  const row = page.getByRole("checkbox", { name: label });
  await expect(row).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("Due " + today).first()).toBeVisible();
  await row.click();
  await expect(row).toHaveAttribute("aria-checked", "true", { timeout: 15000 });
  await page.reload();
  await expect(row).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText("Due " + today).first()).toBeVisible();
  await page.getByText(label, { exact: true }).click();
  await expect(page.getByLabel("Category", { exact: true })).toHaveValue(
    "Study",
  );
  await expect(page.getByLabel("Priority", { exact: true })).toHaveValue(
    "High",
  );
  await expect(page.getByLabel("Due date (optional)")).toHaveValue(today);
  await page.getByLabel("Task name").fill(label + " updated");
  await page.getByText("Save changes").click();
  await page.getByText(label + " updated", { exact: true }).click();
  await expect(page.getByLabel("Category", { exact: true })).toHaveValue(
    "Study",
  );
  await expect(page.getByLabel("Priority", { exact: true })).toHaveValue(
    "High",
  );
  await expect(page.getByLabel("Due date (optional)")).toHaveValue(today);
  await page.getByText("Delete", { exact: true }).click();
  await page.getByRole("button", { name: "Delete task" }).click();
  await expect(row).toHaveCount(0, { timeout: 15000 });
  await page.reload();
  await expect(row).toHaveCount(0);
  await page.getByRole("button", { name: "Edit profile" }).click();
  await page.getByLabel("Display name").fill("Mentat Tester");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByText("Profile updated")).toBeVisible({
    timeout: 15000,
  });
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: /, Mentat\s*$/ }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: /, Mentat\s*$/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login\?message=logout/, { timeout: 20000 });
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
});
