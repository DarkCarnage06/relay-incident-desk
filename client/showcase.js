import { openIncident, reviseIncident } from "../server/domain.js";
import { examples } from "../server/samples.js";
import { incidentFields, editFields, updateFields } from "../shared/rules.js";

// Only bundled in the public demo. Keep sample data isolated by browser profile.
const key = "relay:showcase:v1";
const asJson = (value) => JSON.parse(JSON.stringify(value));

async function transaction(action) {
  // Serialize read-modify-write across tabs on this origin.
  try {
    return await navigator.locks.request(key, action);
  } catch (error) {
    if (error instanceof DOMException || !navigator.locks) {
      throw new Error(
        "Allow site storage in a current browser to run the demo.",
      );
    }
    throw error;
  }
}

function records() {
  const saved = localStorage.getItem(key);
  if (saved) return JSON.parse(saved);
  const initial = asJson(examples());
  localStorage.setItem(key, JSON.stringify(initial));
  return initial;
}

function save(row, rows) {
  const next = [row, ...rows.filter((other) => other._id !== row._id)];
  localStorage.setItem(key, JSON.stringify(next));
  return asJson(row);
}

function change(item, fields, schema) {
  return transaction(() => {
    const rows = records();
    const current = rows.find((row) => row._id === item._id);
    if (
      !current ||
      current.version !== item.version ||
      current.createdAt !== item.createdAt
    ) {
      const error = new Error(
        "Someone updated this incident. Refresh and review the latest version.",
      );
      error.status = 409;
      throw error;
    }
    const input = schema.parse({ ...fields, version: item.version });
    return save(reviseIncident(current, input), rows);
  });
}

export const api = {
  list: () => transaction(() => ({ mode: "browser", incidents: records() })),
  create: (fields) =>
    transaction(() => {
      const rows = records();
      const item = openIncident(incidentFields.parse(fields));
      if (rows.some((row) => row._id === item._id))
        throw new Error("Duplicate incident ID. Please try again.");
      return save(item, rows);
    }),
  edit: (item, fields) => change(item, fields, editFields),
  post: (item, fields) => change(item, fields, updateFields),
  reset: () =>
    transaction(() => {
      for (const name of Object.keys(sessionStorage))
        if (name.startsWith("relay:note:")) sessionStorage.removeItem(name);
      localStorage.removeItem(key);
      history.replaceState(null, "", location.pathname);
      location.reload();
    }),
};
