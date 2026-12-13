import { test } from "node:test";
import assert from "node:assert/strict";
import { serve, valid } from "./http.js";
import { memoryStore } from "../server/store.js";
import { examples } from "../server/samples.js";
import { incidentFields } from "../shared/rules.js";

test("create, assign, investigate, resolve and reopen retain the timeline", async (t) => {
  const call = await serve(t);
  const { data: item, status } = await call("", "POST", {
    ...valid,
    title: "  " + valid.title + " ",
  });
  assert.equal(status, 201);
  assert.equal(item.title, valid.title);
  const path = "/" + item._id;
  const edit = await call(path, "PUT", {
    ...valid,
    version: 1,
    owner: "Alex Morgan",
  });
  assert.equal(edit.data.owner, "Alex Morgan");
  assert.match(edit.data.events[1].note, /Maya Patel → Alex Morgan/);
  const update = (version, status) =>
    call(path + "/updates", "POST", {
      version,
      status,
      note: "Checked request logs.",
    });
  assert.equal(
    (await update(2, "Investigating")).data.events[2].label,
    "Update posted",
  );
  const closed = await update(3, "Resolved");
  assert.ok(closed.data.resolvedAt);
  assert.equal((await update(4, "Monitoring")).status, 422);
  const opened = await update(4, "Investigating");
  assert.equal(opened.data.resolvedAt, null);
  assert.equal(opened.data.events.at(-1).label, "Reopened");
  assert.equal(opened.data.events.length, 5);
  assert.deepEqual((await call()).data.incidents, [opened.data]);
});

test("strict input prevents overriding server fields, empty strings and invalid choices", async (t) => {
  const call = await serve(t);
  for (const bad of [
    { title: "     " },
    { owner: "Other" },
    { priority: "P0" },
    { service: ["Payments"] },
    { version: 1 },
    { status: "Resolved" },
    { description: "x".repeat(1001) },
    { _id: "INC-2345" },
  ]) {
    const result = await call("", "POST", { ...valid, ...bad });
    assert.equal(result.status, 400);
    assert.ok(result.data.error);
  }
  assert.equal((await call()).data.incidents.length, 0);
});

test("malformed, non-JSON and oversized bodies get distinct errors", async (t) => {
  const call = await serve(t);
  assert.equal((await call("", "POST", "{")).status, 400);
  assert.equal((await call("", "POST", "text", "text/plain")).status, 415);
  assert.equal(
    (await call("", "POST", { title: "x".repeat(17000) })).status,
    413,
  );
  assert.equal((await call("/not-a-route")).status, 404);
});

test("invalid ID, unknown ID, stale version and no-op do not write", async (t) => {
  const call = await serve(t);
  const { data: item } = await call("", "POST", valid);
  const path = "/" + item._id;
  const body = { ...valid, version: 1 };
  assert.equal((await call("/bad", "PUT", body)).status, 400);
  assert.equal((await call("/INC-1010", "PUT", body)).status, 404);
  assert.equal((await call(path, "PUT", body)).status, 422);
  assert.equal((await call(path, "PUT", { ...body, version: 5 })).status, 409);
  for (const fields of [
    { note: "  " },
    { status: "Pending" },
    { version: "1" },
    { note: "a".repeat(601) },
  ]) {
    assert.equal(
      (
        await call(path + "/updates", "POST", {
          version: 1,
          note: "Check",
          status: "Monitoring",
          ...fields,
        })
      ).status,
      400,
    );
  }
  assert.equal((await call()).data.incidents[0].version, 1);
});

test("force both writers to read version 1 before either attempts replacement", async (t) => {
  const store = memoryStore();
  const get = store.get;
  let unlock,
    reads = 0;
  const gate = new Promise((resolve) => {
    unlock = resolve;
  });
  store.get = async (id) => {
    const snapshot = await get(id);
    if (++reads === 2) unlock();
    await gate;
    return snapshot;
  };
  const call = await serve(t, store);
  const item = (await call("", "POST", valid)).data;
  const writes = await Promise.all(
    ["A", "B"].map((note) =>
      call("/" + item._id + "/updates", "POST", {
        version: 1,
        note,
        status: "Identified",
      }),
    ),
  );
  assert.deepEqual(writes.map((w) => w.status).sort(), [200, 409]);
  assert.equal((await call()).data.incidents[0].events.length, 2);
});

test("service failure hides internal exception details", async (t) => {
  const call = await serve(t, {
    list: async () => {
      throw Error("private detail");
    },
  });
  const result = await call();
  assert.equal(result.status, 503);
  assert.doesNotMatch(result.data.error, /private detail/);
});

test("examples match the shared contract and are sorted by last update", async (t) => {
  const items = examples();
  for (const {
    title,
    description,
    service,
    owner,
    priority,
    events,
    version,
  } of items) {
    incidentFields.parse({ title, description, service, owner, priority });
    assert.equal(events.length, version);
  }
  const call = await serve(t, memoryStore(items.reverse()));
  assert.equal((await call()).data.incidents[0]._id, "INC-1048");
});
