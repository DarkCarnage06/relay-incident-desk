import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";
import { mongoStore } from "../server/store.js";
import { reviseIncident } from "../server/domain.js";
import { serve, valid } from "./http.js";

test("HTTP to real MongoDB: persistence, replay, stale writes and ordering", async (t) => {
  const uri =
    process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017/relay_tests";
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  const collection = client.db().collection("test_" + randomUUID());
  await client.connect();
  try {
    const call = await serve(t, mongoStore(collection));
    const { data: first } = await call("", "POST", valid);
    const { data: second } = await call("", "POST", {
      ...valid,
      title: "Other checkout issue",
    });
    const path = "/" + first._id + "/updates";
    const result = await call(path, "POST", {
      version: 1,
      status: "Resolved",
      note: "Rolled back.",
    });
    assert.equal(result.status, 200);
    assert.equal(
      (
        await call(path, "POST", {
          version: 1,
          status: "Identified",
          note: "Old edit",
        })
      ).status,
      409,
    );
    const saved = await collection.findOne({ _id: first._id });
    assert.equal(saved.events.length, 2);
    assert.equal(saved.version, 2);
    assert.ok(saved.resolvedAt instanceof Date);
    assert.equal(
      await mongoStore(collection).replace({ ...saved, version: 8 }, 1),
      false,
    );
    const other = new MongoClient(uri);
    try {
      const list = await mongoStore(
        other.db().collection(collection.collectionName),
      ).list();
      assert.deepEqual(
        list.map((row) => row._id),
        [first._id, second._id],
      );
      assert.equal(list[0].version, 2);
      await t.test(
        "only one simultaneous replacement of the same snapshot succeeds",
        async () => {
          const base = list[1];
          const store = mongoStore(collection);
          const edits = ["Editor A", "Editor B"].map((title) =>
            reviseIncident(base, { ...valid, title, version: base.version }),
          );
          const results = await Promise.all(
            edits.map((edit) => store.replace(edit, base.version)),
          );
          assert.equal(results.filter(Boolean).length, 1);
          const winner = await other
            .db()
            .collection(collection.collectionName)
            .findOne({ _id: second._id });
          assert.equal(winner.version, base.version + 1);
          assert.equal(winner.title, edits[results.indexOf(true)].title);
          assert.equal(winner.events.length, base.events.length + 1);
        },
      );
    } finally {
      await other.close();
    }
  } finally {
    try {
      await collection.drop();
    } finally {
      await client.close();
    }
  }
});
