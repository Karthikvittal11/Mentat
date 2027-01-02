import { test, expect } from "@playwright/test";

test("calendar switches day, week and month and moves between periods", async ({
  page,
}) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Schedule" }).first().click();
  const calendar = page.getByRole("region", { name: "Calendar" });
  await expect(calendar).toBeVisible();
  await expect(calendar.locator("time")).toHaveCount(42);
  await calendar.getByRole("button", { name: "Week", exact: true }).click();
  await expect(calendar.locator("time")).toHaveCount(7);
  const firstWeek = await calendar
    .locator("time")
    .first()
    .getAttribute("datetime");
  await calendar.getByRole("button", { name: "Next week" }).click();
  expect(
    await calendar.locator("time").first().getAttribute("datetime"),
  ).not.toBe(firstWeek);
  await calendar.getByRole("button", { name: "Day", exact: true }).click();
  await expect(calendar.locator("time")).toHaveCount(1);
  await calendar.getByRole("button", { name: "Today" }).click();
  const today = new Date();
  await expect(calendar.locator("time")).toHaveAttribute(
    "datetime",
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`,
  );
});

test("a task moves when its due date changes", async ({ page }) => {
  await page.goto("/demo");
  await page.getByText("New task").click();
  await page.getByLabel("Task name").fill("Calendar task test");
  const today = new Date();
  const tomorrow = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + 1,
  );
  const dateText = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  await page.getByLabel("Due date (optional)").fill(dateText(today));
  await page.getByRole("dialog").getByText("Add task").click();
  await page.getByRole("button", { name: "Schedule" }).first().click();
  const calendar = page.getByRole("region", { name: "Calendar" });
  await calendar.getByRole("button", { name: "Day", exact: true }).click();
  const task = calendar.getByRole("button", {
    name: "Task: Calendar task test",
  });
  await expect(task).toBeVisible();
  await task.click();
  await page.getByLabel("Due date (optional)").fill(dateText(tomorrow));
  await page.getByRole("dialog").getByText("Save changes").click();
  await page.getByRole("button", { name: "Schedule" }).first().click();
  await calendar.getByRole("button", { name: "Day", exact: true }).click();
  await expect(task).toHaveCount(0);
  await calendar.getByRole("button", { name: "Next day" }).click();
  await expect(task).toBeVisible();
});
