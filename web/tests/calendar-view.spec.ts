import { test, expect } from "@playwright/test";

test("calendar switches day, week and month and moves between periods", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Schedule" }).first().click();
  const calendar = page.getByRole("region", { name: "Calendar" });
  await expect(calendar).toBeVisible();
  await expect(calendar.locator("time")).toHaveCount(42);
  await calendar.getByRole("button", { name: "Week", exact: true }).click();
  await expect(calendar.locator("time")).toHaveCount(7);
  const firstWeek = await calendar.locator("time").first().getAttribute("datetime");
  await calendar.getByRole("button", { name: "Next week" }).click();
  expect(await calendar.locator("time").first().getAttribute("datetime")).not.toBe(firstWeek);
  await calendar.getByRole("button", { name: "Day", exact: true }).click();
  await expect(calendar.locator("time")).toHaveCount(1);
  await calendar.getByRole("button", { name: "Today" }).click();
  const today = new Date();
  await expect(calendar.locator("time")).toHaveAttribute("datetime", `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`);
});
