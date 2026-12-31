import { test, expect } from "@playwright/test";

test("MAGI starts and stops microphone capture and releases it on close", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const probe = window as typeof window & {
      micStarts: number;
      micStops: number;
    };
    probe.micStarts = 0;
    probe.micStops = 0;
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => {
          probe.micStarts += 1;
          const track = {
            stop: () => {
              probe.micStops += 1;
            },
            addEventListener: () => {},
          };
          return {
            getTracks: () => [track],
            getAudioTracks: () => [track],
          };
        },
      },
    });
  });

  await page.goto("/demo");
  await page.getByRole("button", { name: "MAGI preview" }).first().click();
  const dialog = page.getByRole("dialog", { name: "MAGI preview" });
  const start = dialog.getByRole("button", { name: "Start listening" });
  await expect(start).toHaveAttribute("aria-pressed", "false");
  expect(
    await page.evaluate(
      () => (window as typeof window & { micStarts: number }).micStarts,
    ),
  ).toBe(0);

  await start.click();
  const stop = dialog.getByRole("button", { name: "Stop listening" });
  await expect(stop).toHaveAttribute("aria-pressed", "true");
  await stop.click();
  await expect(start).toBeVisible();
  expect(
    await page.evaluate(
      () => (window as typeof window & { micStops: number }).micStops,
    ),
  ).toBe(1);

  await start.click();
  await expect(stop).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toHaveCount(0);
  expect(
    await page.evaluate(
      () => (window as typeof window & { micStops: number }).micStops,
    ),
  ).toBe(2);
});
