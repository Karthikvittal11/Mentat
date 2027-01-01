import { test, expect } from "@playwright/test";

test("MAGI recognizes a phrase and stops on close", async ({ page }) => {
  await page.addInitScript(() => {
    const probe = window as typeof window & {
      speechStarts: number;
      speechStops: number;
      speechAborts: number;
      speechInstance: {
        onresult: ((event: unknown) => void) | null;
        onend: (() => void) | null;
      };
      webkitSpeechRecognition: unknown;
      SpeechRecognition: unknown;
    };
    probe.speechStarts = 0;
    probe.speechStops = 0;
    probe.speechAborts = 0;
    probe.SpeechRecognition = class {
      onresult: ((event: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      onerror = null;
      constructor() {
        probe.speechInstance = this;
      }
      start() {
        probe.speechStarts += 1;
      }
      stop() {
        probe.speechStops += 1;
        this.onend?.();
      }
      abort() {
        probe.speechAborts += 1;
      }
    };
  });
  await page.goto("/demo");
  await page.getByRole("button", { name: "MAGI preview" }).first().click();
  const dialog = page.getByRole("dialog", { name: "MAGI preview" });
  const start = dialog.getByRole("button", { name: "Start listening" });
  await expect(start).toHaveAttribute("aria-pressed", "false");
  expect(
    await page.evaluate(
      () => (window as typeof window & { speechStarts: number }).speechStarts,
    ),
  ).toBe(0);
  await start.click();
  await expect(
    dialog.getByRole("button", { name: "Stop listening" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.evaluate(() => {
    const probe = window as typeof window & {
      speechInstance: { onresult: ((event: unknown) => void) | null };
    };
    probe.speechInstance.onresult?.({
      results: [{ 0: { transcript: "Test my microphone" }, isFinal: true }],
    });
  });
  await expect(dialog.getByLabel("Recognized speech")).toHaveText(
    "Test my microphone",
  );
  await dialog.getByRole("button", { name: "Stop listening" }).click();
  await expect(start).toBeVisible();
  expect(
    await page.evaluate(
      () => (window as typeof window & { speechStops: number }).speechStops,
    ),
  ).toBe(1);
  await start.click();
  await dialog.getByRole("button", { name: "Close" }).click();
  expect(
    await page.evaluate(
      () => (window as typeof window & { speechAborts: number }).speechAborts,
    ),
  ).toBe(1);
});

test("MAGI explains when speech recognition is unsupported", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechRecognition", {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(window, "webkitSpeechRecognition", {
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
    "unavailable in this browser",
  );
});
