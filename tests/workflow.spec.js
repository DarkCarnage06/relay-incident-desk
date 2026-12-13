import { test as base, expect } from "@playwright/test";
import { once } from "node:events";
import { createRequire } from "node:module";
import { createApp } from "../server/app.js";
import { memoryStore } from "../server/store.js";
import { examples } from "../server/samples.js";

const require = createRequire(import.meta.url);
const test = base.extend({
  desk: async ({ page }, use) => {
    const server = createApp(memoryStore(examples())).listen(0, "127.0.0.1");
    await once(server, "listening");
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    try {
      await page.goto("http://127.0.0.1:" + server.address().port);
      await expect(
        page.getByRole("button", { name: /Elevated checkout/ }),
      ).toBeVisible();
      await use(page);
      expect(errors).toEqual([]);
    } finally {
      server.closeAllConnections();
      server.close();
    }
  },
});
const button = (page, name) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const detail = (page) => page.getByRole("region", { name: "Incident details" });
const search = (page) => page.getByRole("searchbox");

test("create, edit, resolve, refresh and reopen one incident", async ({
  desk,
}) => {
  await button(desk, "New incident").click();
  const form = desk.getByRole("dialog");
  await form.getByLabel("Title").fill("Bad");
  await form
    .getByLabel("Description")
    .fill("A queue of retrying messages is growing.");
  await button(form, "Create incident").click();
  await expect(form.getByRole("alert")).toContainText("5 characters");
  await form.getByLabel("Title").fill("Failed email delivery");
  await form.getByLabel("Service").selectOption("Notifications");
  await button(form, "Create incident").click();
  await expect(
    detail(desk).getByRole("heading", { name: "Failed email delivery" }),
  ).toBeVisible();
  await expect(desk).toHaveURL(/#INC-[A-F0-9]{8}$/);
  await button(desk, "Edit").click();
  await form.getByLabel("Owner").selectOption("Maya Patel");
  await button(form, "Save changes").click();
  await expect(detail(desk)).toContainText("Unassigned → Maya Patel");
  await desk.getByLabel("Update status").selectOption("Resolved");
  await desk.getByLabel("Update note").fill("Replayed every message.");
  await button(desk, "Resolve incident").click();
  await expect(button(desk, /Resolved 4/)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await desk.reload();
  await expect(detail(desk)).toContainText("Replayed every message.");
  await desk.getByLabel("Update note").fill("One region is still affected.");
  await button(desk, "Reopen incident").click();
  await expect(detail(desk)).toContainText("Reopened");
  await expect(desk.getByLabel("Update status")).toHaveValue("Investigating");
});

test("search, filter, service drill-down, activity and keyboard navigation", async ({
  desk,
}) => {
  await desk.keyboard.press("/");
  await expect(search(desk)).toBeFocused();
  await search(desk).fill("checkout payments");
  await expect(desk.locator(".incident")).toHaveCount(1);
  await button(desk, "Filters").click();
  await desk.getByLabel("Filter by severity").selectOption("P3");
  await expect(desk.getByText("No matching incidents")).toBeVisible();
  await button(desk, "Show all incidents").click();
  await expect(desk.locator(".incident")).toHaveCount(9);
  await button(desk, "Services").click();
  await button(desk, /Notifications/).click();
  await expect(desk.locator(".incident")).toHaveCount(2);
  await button(desk, "Activity").click();
  await button(desk, /Rebuilt the affected index/).click();
  await expect(detail(desk)).toContainText("Duplicate product listings");
  await button(desk, "Keyboard shortcuts").click();
  await desk.keyboard.press("Escape");
  await expect(desk.getByRole("dialog")).toHaveCount(0);
});

test("two browser tabs preserve a draft across a version conflict", async ({
  desk,
  context,
}) => {
  const other = await context.newPage();
  await other.goto(desk.url());
  await other.getByLabel("Update note").fill("Second operator’s unsaved note");
  await desk.getByLabel("Update note").fill("Rollback successful");
  await desk.getByLabel("Update status").selectOption("Monitoring");
  await button(desk, "Post update").click();
  await expect(detail(desk)).toContainText("Rollback successful");
  await button(other, "Post update").click();
  await expect(other.getByRole("alert")).toContainText("Someone updated");
  await button(other, "Refresh").click();
  await expect(detail(other)).toContainText("Rollback successful");
  await expect(other.getByLabel("Update note")).toHaveValue(
    "Second operator’s unsaved note",
  );
  await expect(other.getByLabel("Update status")).toHaveValue("Monitoring");
  await button(other, "Post update").click();
  await expect(detail(other).locator(".timeline")).toContainText(
    "Second operator’s unsaved note",
  );
});

test("review stale details without losing a draft or overwriting another editor", async ({
  desk,
  context,
}) => {
  const other = await context.newPage();
  await other.goto(desk.url());
  await button(other, "Edit").click();
  const draft = other.getByRole("dialog");
  await draft
    .getByLabel("Description")
    .fill("Timeouts affect card payments only.");
  await draft.getByLabel("Title").fill("Checkout timeouts");
  await button(desk, "Edit").click();
  const first = desk.getByRole("dialog");
  await first.getByLabel("Owner").selectOption("Sofia Chen");
  await first.getByLabel("Title").fill("Card payments failing");
  await button(first, "Save changes").click();
  await expect(detail(desk)).toContainText("Sofia Chen");
  await button(draft, "Save changes").click();
  await expect(draft.getByRole("alert")).toContainText("Someone updated");
  await expect(draft.getByLabel("Description")).toHaveValue(
    "Timeouts affect card payments only.",
  );
  await other.route("**/api/incidents", (route) => route.abort(), { times: 1 });
  await button(draft, "Review changes").click();
  await expect(draft.getByRole("alert")).toContainText("Could not load");
  await expect(draft.getByLabel("Title")).toHaveValue("Checkout timeouts");
  await button(draft, "Review changes").click();
  await expect(
    draft.getByText("Card payments failing", { exact: true }),
  ).toBeVisible();
  await expect(
    draft.getByText("Checkout timeouts", { exact: true }),
  ).toBeVisible();
  await button(draft, "Use saved").click();
  await expect(draft.getByLabel("Owner")).toHaveValue("Sofia Chen");
  await expect(draft.getByLabel("Title")).toHaveValue("Card payments failing");
  await expect(draft.getByLabel("Description")).toHaveValue(
    "Timeouts affect card payments only.",
  );
  await button(draft, "Save changes").click();
  await expect(draft).toHaveCount(0);
  await desk.reload();
  await expect(detail(desk)).toContainText(
    "Timeouts affect card payments only.",
  );
  await expect(detail(desk)).toContainText("Card payments failing");
  await expect(detail(desk)).toContainText("Sofia Chen");
});

test("review can repeat after another edit and matching values need no write", async ({
  desk,
  context,
}) => {
  const other = await context.newPage();
  await other.goto(desk.url());
  await other.setViewportSize({ width: 320, height: 740 });
  await button(other, /Elevated checkout/).click();
  await button(other, "Edit").click();
  const draft = other.getByRole("dialog");
  await draft.getByLabel("Title").fill("X".repeat(100));
  const rename = async (title) => {
    await button(desk, "Edit").click();
    await desk.getByRole("dialog").getByLabel("Title").fill(title);
    await button(desk, "Save changes").click();
    await expect(desk.locator("#detail-title")).toHaveText(title);
  };
  await rename("First change");
  await button(draft, "Save changes").click();
  await button(draft, "Review changes").click();
  await expect(button(draft, "Keep mine")).toBeVisible();
  expect(await draft.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(
    true,
  );
  await button(draft, "Keep mine").click();
  await expect(draft.getByLabel("Title")).toHaveValue("X".repeat(100));
  await rename("X".repeat(100));
  await button(draft, "Save changes").click();
  await button(draft, "Review changes").click();
  await button(draft, "Done").click();
  await expect(draft).toHaveCount(0);
  await expect(
    detail(other).getByRole("heading", { name: "Timeline 5" }),
  ).toBeVisible();
});

test("failed fetch exposes retry without destroying the visible queue", async ({
  desk,
}) => {
  await desk.route("**/api/incidents", (route) => route.abort(), { times: 1 });
  await button(desk, "Refresh incidents").click();
  await expect(desk.getByRole("alert")).toContainText("Cannot reach Relay");
  await expect(desk.locator(".incident")).toHaveCount(6);
  await button(desk, "Retry").click();
  await expect(desk.getByRole("alert")).toHaveCount(0);
});

test("phone navigation and long content stay within the viewport", async ({
  desk,
}) => {
  await desk.setViewportSize({ width: 320, height: 740 });
  await button(desk, "Refresh incidents").click();
  await expect(button(desk, "Refresh incidents")).toBeEnabled();
  await expect(search(desk)).toBeVisible();
  await button(desk, /Elevated checkout/).click();
  await expect(detail(desk)).toBeVisible();
  await button(desk, "Edit").click();
  await desk.getByLabel("Title", { exact: true }).fill("X".repeat(100));
  await button(desk, "Save changes").click();
  await expect(desk.locator("#detail-title")).toHaveText("X".repeat(100));
  await expect(desk.evaluate(() => document.body.scrollWidth)).resolves.toBe(
    320,
  );
  await button(desk, "Back to incidents").click();
  await expect(search(desk)).toBeVisible();
  expect(await desk.evaluate(() => document.body.scrollWidth)).toBe(320);
});

test("a draft follows its incident across mobile back, navigation and reload", async ({
  desk,
}) => {
  await desk.setViewportSize({ width: 390, height: 844 });
  const note = desk.getByLabel("Update note");
  await button(desk, /Delayed password/).click();
  await note.fill("Worker capacity is still limited.");
  await button(desk, "Back to incidents").click();
  await button(desk, /Elevated checkout/).click();
  await expect(note).toHaveValue("");
  await button(desk, "Services").click();
  await button(desk, "Incidents").click();
  await button(desk, /Delayed password/).click();
  await desk.reload();
  await expect(note).toHaveValue("Worker capacity is still limited.");
  await button(desk, "Post update").click();
  await expect(note).toHaveValue("");
  await desk.reload();
  await expect(note).toHaveValue("");
});

test("axe checks the workspace, report dialog and phone detail", async ({
  desk,
}) => {
  await desk.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  async function scan() {
    const issues = await desk.evaluate(async () =>
      (await window.axe.run()).violations.map((v) => ({
        id: v.id,
        targets: v.nodes.map((n) => n.target),
      })),
    );
    expect(issues).toEqual([]);
  }
  await scan();
  await button(desk, "New incident").click();
  await scan();
  await desk.keyboard.press("Escape");
  await desk.setViewportSize({ width: 390, height: 844 });
  await button(desk, /Elevated checkout/).click();
  await scan();
});
