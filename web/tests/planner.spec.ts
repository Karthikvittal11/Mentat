import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

test("mobile guest can add, edit, complete and delete a task", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.getByText("New task").click();
  await page.getByLabel("Task name").fill("Buy coffee");
  await page.getByText("Create task").click();
  await page.getByText("Buy coffee", { exact: true }).click();
  await page.getByLabel("Task name").fill("Buy local coffee");
  await page.getByText("Save changes").click();
  await page.getByRole("checkbox", { name: "Buy local coffee" }).click();
  await page.reload();
  await expect(
    page.getByRole("checkbox", { name: "Buy local coffee" }),
  ).toBeChecked();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await page.getByText("Buy local coffee", { exact: true }).click();
  await page.getByText("Delete", { exact: true }).click();
  await page.getByText("Delete task", { exact: true }).click();
  await expect(page.getByText("Buy local coffee")).toHaveCount(0);
});

test("email verification, private dashboard and sign out", async ({
  page,
  request,
}) => {
  const email = randomUUID() + "@example.com";
  await page.goto("/");
  await page.getByText("Sign in or register").click();
  await page.getByText("Create account").click();
  await page.getByLabel("Name", { exact: true }).fill("Mira");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password").fill("A-sample-pass-23");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Verification code")).toBeVisible({
    timeout: 15000,
  });
  const mail = "http://127.0.0.1:8025/api/v1/";
  const inbox = await (await request.get(mail + "messages")).json();
  const item = inbox.messages.find(
    (m: { To: { Address: string }[] }) => m.To[0].Address === email,
  );
  const body = await (await request.get(mail + "message/" + item.ID)).json();
  await page
    .getByLabel("Verification code")
    .fill(body.HTML.match(/code is (\d+)/)[1]);
  await page.getByRole("button", { name: "Verify email" }).click();
  await expect(page.getByText("No tasks here yet.")).toBeVisible();
  await page.getByText("New task").click();
  await page.getByLabel("Task name").fill("Private checklist");
  await page.getByText("Create task").click();
  await expect(page.getByText("Private checklist")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Private checklist")).toBeVisible();
  await page.getByText(email).click();
  await page.getByText("Sign out").click();
  await expect(page.getByText("Sign in or register")).toBeVisible();
  await expect(page.getByText("Private checklist")).toHaveCount(0);
});
