import { incidentFields } from "../shared/rules.js";

// Compare the same five editable fields on each snapshot. Never copy metadata into a PUT.
export function mergeIncidentFields(base, draft, latest) {
  const fields = {};
  const conflicts = [];
  for (const key of Object.keys(incidentFields.shape)) {
    const mine = draft[key] !== base[key];
    const theirs = latest[key] !== base[key];
    fields[key] = mine ? draft[key] : latest[key];
    if (mine && theirs && draft[key] !== latest[key]) conflicts.push(key);
  }
  return { fields, conflicts };
}
