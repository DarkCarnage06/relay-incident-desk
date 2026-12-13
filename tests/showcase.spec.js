import { test, expect } from "@playwright/test";
import { once } from "node:events";
import express from "express";
import { build } from "vite";

test("the public demo persists changes, detects conflicts, isolates visitors and resets", async ({
  page,
  context,
  browser,
}, info) => {
  const outDir = info.outputPath("showcase");
  await build({ mode: "showcase", build: { outDir }, logLevel: "error" });
  const server = express().use(express.static(outDir)).listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port;
  const visitor = await browser.newPage({
    viewport: { width: 320, height: 740 },
  });
  const button = (p, name) => p.getByRole("button", { name, exact: true });
  try {
    await page.goto(url);
    await expect(button(page, "Browser demo")).toBeVisible();
    const second = await context.newPage();
    await second.goto(url);
    await second.getByLabel("Update note").fill("Review the last region");
    await page.getByLabel("Update note").fill("Rollback verified");
    await page.getByLabel("Update status").selectOption("Resolved");
    await button(page, "Resolve incident").click();
    await expect(page.locator(".timeline")).toContainText("Rollback verified");
    await button(second, "Post update").click();
    await expect(second.getByRole("alert")).toContainText("Someone updated");
    await button(second, "Refresh").click();
    await expect(second.locator(".timeline")).toContainText(
      "Rollback verified",
    );
    await expect(second.getByLabel("Update note")).toHaveValue(
      "Review the last region",
    );
    await page.reload();
    await expect(page.locator(".timeline")).toContainText("Rollback verified");
    await button(second, "Edit").click();
    const draft = second.getByRole("dialog");
    await draft.getByLabel("Title").fill("Card payments recovered");
    await button(page, "Edit").click();
    await page
      .getByRole("dialog")
      .getByLabel("Owner")
      .selectOption("Alex Morgan");
    await button(page, "Save changes").click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await button(draft, "Save changes").click();
    await button(draft, "Review changes").click();
    await expect(draft.getByLabel("Owner")).toHaveValue("Alex Morgan");
    await expect(draft.getByLabel("Title")).toHaveValue(
      "Card payments recovered",
    );
    await button(draft, "Save changes").click();
    await expect(draft).toHaveCount(0);
    await page.reload();
    await expect(page.locator("#detail-title")).toHaveText(
      "Card payments recovered",
    );
    await expect(
      page.getByRole("region", { name: "Incident details" }),
    ).toContainText("Alex Morgan");
    await visitor.goto(url);
    await expect(visitor.locator(".incident")).toHaveCount(6);
    expect(await visitor.evaluate(() => document.body.scrollWidth)).toBe(320);
    await button(second, "Edit").click();
    await draft.getByLabel("Title").fill("A draft from before reset");
    await button(page, "Browser demo").click();
    await button(page, "Reset demo").click();
    await expect(page.locator(".incident")).toHaveCount(6);
    await expect(page.locator(".timeline")).not.toContainText(
      "Rollback verified",
    );
    await button(draft, "Save changes").click();
    await button(draft, "Review changes").click();
    await expect(draft.getByRole("alert")).toContainText("no longer available");
    await expect(draft.getByLabel("Title")).toHaveValue(
      "A draft from before reset",
    );
    await expect(page.locator("#detail-title")).toHaveText(
      "Elevated checkout failures",
    );
    await button(page, "New incident").click();
    const form = page.getByRole("dialog");
    await form.getByLabel("Title").fill("Testing the public demo");
    await form
      .getByLabel("Description")
      .fill("A temporary report for this browser.");
    await button(form, "Create incident").click();
    await expect(page.locator("#detail-title")).toHaveText(
      "Testing the public demo",
    );
    await visitor.reload();
    await expect(visitor.locator(".incident")).toHaveCount(6);
  } finally {
    await visitor.close();
    server.closeAllConnections();
    server.close();
  }
});
