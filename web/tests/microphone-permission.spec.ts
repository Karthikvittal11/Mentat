import { test, expect } from "@playwright/test";

test("denied microphone keeps typed commands available", async ({ page }) => {
  await page.addInitScript(() => {
    const probe = window as typeof window & { recognition: { onerror: ((event: {error:string}) => void) | null }; SpeechRecognition: unknown };
    probe.SpeechRecognition = class {
      onerror: ((event: {error:string}) => void) | null = null;
      onend = null;
      onresult = null;
      constructor() { probe.recognition = this; }
      start() { setTimeout(() => this.onerror?.({error:"not-allowed"}), 0); }
      stop() {}
      abort() {}
    };
  });
  await page.goto("/demo");
  await page.getByRole("button", { name: "MAGI preview" }).first().click();
  const dialog = page.getByRole("dialog", { name: "MAGI preview" });
  await dialog.getByRole("button", { name: "Start listening" }).click();
  await expect(dialog.getByRole("status")).toContainText("Microphone access was denied");
  const input = dialog.getByLabel("Type a command or edit recognized speech");
  await expect(input).toBeFocused();
  await input.fill("show my tasks");
  await dialog.getByRole("button", { name: "Submit command" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: "My tasks" }).first()).toHaveAttribute("aria-current", "page");
});
