import { test, expect } from "@playwright/test";

test("MAGI keeps text commands and responses accessible without browser speech APIs", async ({
  page,
}) => {
  await page.addInitScript(() => {
    for (const name of [
      "SpeechRecognition",
      "webkitSpeechRecognition",
      "speechSynthesis",
      "SpeechSynthesisUtterance",
    ])
      Object.defineProperty(window, name, {
        configurable: true,
        value: undefined,
      });
  });
  await page.goto("/demo");
  await page.getByRole("button", { name: "MAGI preview" }).first().click();
  const dialog = page.getByRole("dialog", { name: "MAGI preview" });
  await expect(
    dialog.getByRole("button", { name: "Start listening" }),
  ).toBeDisabled();
  await expect(dialog.getByRole("status")).toContainText(
    "type a command below",
  );
  await dialog
    .getByLabel("Type a command or edit recognized speech")
    .fill("do something");
  await dialog.getByRole("button", { name: "Submit command" }).click();
  await expect(
    dialog.getByRole("region", { name: "MAGI response" }),
  ).toContainText("I’m not sure what you want to do");
  await expect(
    dialog.getByRole("button", { name: "Read response aloud" }),
  ).toBeDisabled();
  await expect(
    dialog.getByText("Read aloud is unavailable in this browser.", {
      exact: false,
    }),
  ).toBeVisible();
});
