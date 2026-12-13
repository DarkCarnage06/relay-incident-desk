import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeIncidentFields } from "../client/merge.js";
import { valid } from "./http.js";

test("matching edits agree and independent edits survive without copying metadata", () => {
  const base = Object.freeze({ ...valid, version: 1 });
  const draft = Object.freeze({
    ...valid,
    title: "New title",
    description: "Local description",
  });
  const latest = Object.freeze({
    ...valid,
    title: "New title",
    owner: "Noah Singh",
    version: 2,
    events: [],
  });
  assert.deepEqual(mergeIncidentFields(base, draft, latest), {
    fields: { ...draft, owner: latest.owner },
    conflicts: [],
  });
});

test("only competing changes need review and the local draft remains available", () => {
  const draft = {
    ...valid,
    title: "My title",
    priority: "P3",
    owner: "Sofia Chen",
  };
  const latest = {
    ...valid,
    title: "Their title",
    priority: "P2",
    owner: "Sofia Chen",
  };
  const { fields, conflicts } = mergeIncidentFields(valid, draft, latest);
  assert.deepEqual(fields, draft);
  assert.deepEqual(conflicts.sort(), ["priority", "title"]);
});
