import { test, expect } from "@playwright/test";

test("response playback supports stop, mute, and cleanup", async ({ page }) => {
  await page.addInitScript(() => {
    const probe = window as typeof window & {
      reads: string[];
      cancels: number;
    };
    probe.reads = [];
    probe.cancels = 0;
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        speak: (utterance: SpeechSynthesisUtterance) =>
          probe.reads.push(utterance.text),
        cancel: () => {
          probe.cancels += 1;
        },
      },
    });
  });
  await page.goto("/demo");
  await page.getByRole("button", { name: "MAGI preview" }).first().click();
  const dialog = page.getByRole("dialog", { name: "MAGI preview" });
  await dialog
    .getByLabel("Type a command or edit recognized speech")
    .fill("do something");
  await dialog.getByRole("button", { name: "Submit command" }).click();
  const read = dialog.getByRole("button", { name: "Read response aloud" });
  await read.click();
  expect(
    await page.evaluate(
      () => (window as typeof window & { reads: string[] }).reads,
    ),
  ).toEqual([
    "I’m not sure what you want to do. Please try one command, such as ‘create task Buy milk’, ‘complete task Buy milk’, or ‘show my tasks’.",
  ]);
  await dialog.getByRole("button", { name: "Stop speaking" }).click();
  await expect(read).toBeEnabled();
  await read.click();
  await dialog.getByRole("button", { name: "Mute voice", exact: true }).click();
  await expect(read).toBeDisabled();
  await dialog
    .getByRole("button", { name: "Unmute voice", exact: true })
    .click();
  await read.click();
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  expect(
    await page.evaluate(
      () => (window as typeof window & { cancels: number }).cancels,
    ),
  ).toBe(3);
});
