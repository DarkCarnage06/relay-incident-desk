import { randomBytes } from "node:crypto";
import { isResolved, nextStages } from "../shared/rules.js";

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function openIncident(
  fields,
  now = new Date(),
  id = "INC-" + randomBytes(4).toString("hex").toUpperCase(),
) {
  return {
    _id: id,
    ...fields,
    status: "Investigating",
    version: 1,
    createdAt: now,
    updatedAt: now,
    resolvedAt: null,
    events: [{ at: now, label: "Incident reported", note: fields.description }],
  };
}

const names = {
  title: "Title",
  description: "Description",
  priority: "Severity",
  owner: "Owner",
  service: "Service",
};
export function reviseIncident(previous, fields, now = new Date()) {
  if (previous.events.length >= 200)
    throw new RequestError(
      422,
      "This incident has reached its 200-entry limit.",
    );
  let event, changes;
  if ("status" in fields) {
    const { status, note } = fields;
    if (!nextStages(previous.status).includes(status)) {
      throw new RequestError(
        422,
        "Reopen this incident before posting more updates.",
      );
    }
    const label = isResolved(previous)
      ? "Reopened"
      : status === previous.status
        ? "Update posted"
        : status;
    event = { at: now, label, note };
    changes = { status, resolvedAt: isResolved(fields) ? now : null };
  } else {
    const { version, ...details } = fields;
    const keys = Object.keys(details).filter(
      (key) => previous[key] !== details[key],
    );
    if (!keys.length)
      throw new RequestError(422, "Change at least one field before saving.");
    const note = keys
      .map((key) =>
        ["title", "description"].includes(key)
          ? names[key] + " edited"
          : names[key] + ": " + previous[key] + " → " + details[key],
      )
      .join(" · ");
    changes = details;
    event = { at: now, label: "Details edited", note };
  }
  return {
    ...previous,
    ...changes,
    version: previous.version + 1,
    updatedAt: now,
    events: [...previous.events, event],
  };
}
