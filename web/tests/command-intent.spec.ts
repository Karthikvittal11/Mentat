import { test, expect } from "@playwright/test";
import { recognizeCommand } from "../app/lib/command-intent";

test("recognizes supported intents and requests clarification", () => {
  expect(recognizeCommand(" Create task Buy Milk! ")).toEqual({
    kind: "create",
    title: "Buy Milk",
  });
  expect(recognizeCommand("complete task Buy Milk")).toEqual({
    kind: "complete",
    title: "Buy Milk",
  });
  expect(recognizeCommand("remove task Buy Milk")).toEqual({
    kind: "delete",
    title: "Buy Milk",
  });
  expect(
    recognizeCommand("schedule event Team sync on 2027-01-10 at 09:30"),
  ).toEqual({
    kind: "calendar",
    title: "Team sync",
    date: "2027-01-10",
    time: "09:30",
  });
  expect(recognizeCommand("show my tasks")).toEqual({
    kind: "navigate",
    view: "My tasks",
  });
  for (const input of [
    "",
    "create task",
    "do something",
    "schedule event Team sync on 2027-02-30 at 09:30",
    "don't delete task Buy Milk",
    "open tasks and delete everything",
  ])
    expect(recognizeCommand(input).kind).toBe("clarify");
});

test("unknown input displays a clarification in MAGI", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "MAGI preview" }).first().click();
  const dialog = page.getByRole("dialog", { name: "MAGI preview" });
  await dialog
    .getByLabel("Type a command or edit recognized speech")
    .fill("do something");
  await dialog.getByRole("button", { name: "Submit command" }).click();
  await expect(
    dialog.getByRole("region", { name: "MAGI response" }),
  ).toContainText("I’m not sure what you want to do");
});

test("the public demo does not create a private task", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "MAGI preview" }).first().click();
  const dialog = page.getByRole("dialog", { name: "MAGI preview" });
  await dialog
    .getByLabel("Type a command or edit recognized speech")
    .fill("create task Buy milk");
  await dialog.getByRole("button", { name: "Submit command" }).click();
  await expect(
    dialog.getByRole("region", { name: "MAGI response" }),
  ).toContainText("Sign in to create a private task");
});

test("the public demo does not complete a private task", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "MAGI preview" }).first().click();
  const dialog = page.getByRole("dialog", { name: "MAGI preview" });
  await dialog
    .getByLabel("Type a command or edit recognized speech")
    .fill("complete task Buy milk");
  await dialog.getByRole("button", { name: "Submit command" }).click();
  await expect(
    dialog.getByRole("region", { name: "MAGI response" }),
  ).toContainText("Sign in to complete a private task");
});

test("MAGI opens a requested view from a typed command", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "MAGI preview" }).first().click();
  const dialog = page.getByRole("dialog", { name: "MAGI preview" });
  await dialog
    .getByLabel("Type a command or edit recognized speech")
    .fill("show my tasks");
  await dialog.getByRole("button", { name: "Submit command" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "My tasks" }).first(),
  ).toHaveAttribute("aria-current", "page");
});

test("the public demo does not delete a private task", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "MAGI preview" }).first().click();
  const dialog = page.getByRole("dialog", { name: "MAGI preview" });
  await dialog
    .getByLabel("Type a command or edit recognized speech")
    .fill("delete task Buy milk");
  await dialog.getByRole("button", { name: "Submit command" }).click();
  await expect(
    dialog.getByRole("region", { name: "MAGI response" }),
  ).toContainText("Sign in to delete a private task");
  await expect(
    dialog.getByRole("button", { name: "Confirm delete" }),
  ).toHaveCount(0);
});
