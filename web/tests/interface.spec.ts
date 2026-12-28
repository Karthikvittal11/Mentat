import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("tour, theme persistence and account screens", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Take a tour").click();
  await page.getByText("Next", { exact: true }).click();
  await page.getByText("Next", { exact: true }).click();
  await page.getByText("Open demo", { exact: true }).last().click();
  await expect(page).toHaveURL(/demo$/);
  await page.getByRole("button", { name: "Change theme" }).click();
  await page.getByRole("button", { name: /^dark$/i }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.goto("/login");
  await expect(page.getByLabel("Email")).toBeVisible();
  await page.getByRole("link", { name: "Sign up" }).click();
  await expect(page.getByLabel("Name")).toBeVisible();
  await page.getByText("Explore demo").click();
  await expect(page).toHaveURL(/demo$/);
});
test("demo tasks, search and focus session", async ({ page }) => {
  await page.goto("/demo");
  await page.locator(".work-head p").filter({ hasText: /,/ }).waitFor();
  await page.getByText("New task").click();
  await page.getByLabel("Task name").fill("Prepare demo");
  await page.getByRole("dialog").getByText("Add task").click();
  await page.getByRole("checkbox", { name: "Prepare demo" }).click();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "67",
  );
  await page.keyboard.press("Control+k");
  await page.getByLabel("Search pages and tasks").fill("Prepare");
  await page.getByRole("dialog").getByText("Prepare demo").click();
  await page.getByText("Delete", { exact: true }).click();
  await page.getByRole("button", { name: "Delete task" }).click();
  await expect(
    page.getByRole("checkbox", { name: "Prepare demo" }),
  ).toHaveCount(0);
  await page.getByLabel("Collapse sidebar").click();
  await page.getByRole("button", { name: "Focus", exact: true }).click();
  await page.getByText("Start focus").click();
  await expect(page.locator(".time")).toHaveText(/24:/);
  await page.getByText("Pause").click();
  await page.getByLabel("Reset timer").click();
  await expect(page.locator(".time")).toHaveText("25:00");
});
test("task priorities, filters, deadlines and today stats", async ({
  page,
}) => {
  await page.goto("/demo");
  await page.locator(".work-head p").filter({ hasText: /,/ }).waitFor();
  const today = await page.evaluate(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  await page.getByText("New task").click();
  await page.getByLabel("Task name").fill("Priority demo");
  await page.getByLabel("Category", { exact: true }).selectOption("Study");
  await page.getByLabel("Priority", { exact: true }).selectOption("High");
  await page.getByLabel("Due date (optional)").fill(today);
  await page.getByRole("dialog").getByText("Add task").click();
  const progress = page.getByRole("progressbar");
  await expect(progress).toHaveAttribute("aria-valuenow", "56");
  const stats = page.locator(".today-stats");
  const due = stats.locator(".stat", { hasText: "Due today" }).locator("dd");
  const completed = stats
    .locator(".stat", { hasText: "Done today" })
    .locator("dd");
  await expect(due).toHaveText("1");
  await expect(completed).toHaveText("0");
  const box = page.getByRole("checkbox", { name: "Priority demo" });
  await box.click();
  await expect(completed).toHaveText("1");
  await expect(progress).toHaveAttribute("aria-valuenow", "67");
  await box.click();
  await expect(completed).toHaveText("0");
  await expect(progress).toHaveAttribute("aria-valuenow", "56");
  await expect(page.getByText("Due " + today)).toBeVisible();
  await page.getByRole("button", { name: "My tasks", exact: true }).click();
  await page.getByLabel("Search tasks").fill("priority");
  await page.getByLabel("Category filter").selectOption("Study");
  await page.getByLabel("Priority filter").selectOption("High");
  await page.getByLabel("Status filter").selectOption("Open");
  await expect(box).toBeVisible();
  await expect(
    page.getByRole("checkbox", { name: "Review design mockups" }),
  ).toHaveCount(0);
  await page.getByLabel("Status filter").selectOption("Done");
  await expect(box).toHaveCount(0);
  await page.getByLabel("Status filter").selectOption("All");
  await page.getByLabel("Priority filter").selectOption("All");
  await page.getByText("Priority demo", { exact: true }).click();
  await expect(page.getByLabel("Category", { exact: true })).toHaveValue(
    "Study",
  );
  await expect(page.getByLabel("Priority", { exact: true })).toHaveValue(
    "High",
  );
  await expect(page.getByLabel("Due date (optional)")).toHaveValue(today);
  await page.getByLabel("Priority", { exact: true }).selectOption("Low");
  await page.getByText("Save changes").click();
  await expect(box).toBeVisible();
  await page.getByText("Priority demo", { exact: true }).click();
  await expect(page.getByLabel("Priority", { exact: true })).toHaveValue(
    "Low",
  );
});
test("mobile navigation and habit toggling", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.keyboard.press("Escape");
  await page.getByText("Explore demo").first().click();
  await page.getByLabel("Workspace menu").click();
  await page.getByRole("dialog").getByText("Habits").click();
  await page.getByText("Drink water").click();
  await expect(page.getByText("Drink water")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(360);
});
for (const path of [
  "/",
  "/login",
  "/signup",
  "/resend-confirmation",
  "/verify-email",
  "/forgot-password",
  "/demo",
  "/status",
]) {
  test("accessibility and page width " + path, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    const errors = violations.map((v) => [
      v.id,
      v.nodes.map((n) => n.target.join(" ")),
    ]);
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 820 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }
    expect(errors).toEqual([]);
  });
}
test("private routes require a verified session", async ({ page }) => {
  for (const route of ["/dashboard", "/reset-password"]) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: "Welcome back" }),
    ).toBeVisible();
  }
  await page.getByText("Forgot password?").click();
  await expect(
    page.getByRole("heading", { name: "Reset your password" }),
  ).toBeVisible();
});
