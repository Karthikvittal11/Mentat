import { test, expect } from "@playwright/test";

test("typed commands submit without any speech or microphone support", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechRecognition", { value: undefined });
    Object.defineProperty(window, "webkitSpeechRecognition", {
      value: undefined,
    });
    Object.defineProperty(navigator, "mediaDevices", { value: undefined });
  });
  await page.goto("/demo");
  await page.getByRole("button", { name: "MAGI preview" }).first().click();
  const dialog = page.getByRole("dialog", { name: "MAGI preview" });
  const input = dialog.getByLabel("Type a command or edit recognized speech");
  await expect(
    dialog.getByRole("button", { name: "Start listening" }),
  ).toBeDisabled();
  await input.fill("   ");
  await expect(
    dialog.getByRole("button", { name: "Submit command" }),
  ).toBeDisabled();
  await input.fill("  Show my tasks  ");
  await input.press("Control+Enter");
  await expect(dialog.getByLabel("Submitted transcript")).toHaveText(
    "Show my tasks",
  );
  await expect(
    dialog.getByRole("region", { name: "MAGI response" }),
  ).toContainText("I received your command: Show my tasks");
});
