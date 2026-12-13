import { useState } from "react";
import {
  incidentFields,
  services,
  priorities,
  owners,
} from "../shared/rules.js";
import { Modal, Select } from "./common.jsx";
import { api } from "./api.js";
import { mergeIncidentFields } from "./merge.js";

const labels = {
  title: "Title",
  description: "Description",
  service: "Service",
  priority: "Severity",
  owner: "Owner",
};

export default function Editor({ incident, close, saved, refresh }) {
  const [base, setBase] = useState(incident);
  const [stale, setStale] = useState(false);
  const [conflicts, setConflicts] = useState([]);
  const [fields, setFields] = useState({
    title: incident?.title ?? "",
    description: incident?.description ?? "",
    service: incident?.service ?? services[0],
    priority: incident?.priority ?? "P2",
    owner: incident?.owner ?? owners[0],
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const change = (key) => (value) => setFields({ ...fields, [key]: value });
  const reviewed = base !== incident;
  const unchanged =
    reviewed &&
    Object.keys(fields).every((key) => fields[key].trim() === base[key]);

  async function review(draft) {
    const latest = await refresh(base._id);
    if (latest === undefined) {
      setError(
        "Could not load the latest version. Your edits are still here. Try again.",
      );
      return;
    }
    if (!latest || latest.createdAt !== base.createdAt) {
      setError(
        "This incident is no longer available. Copy any text you need before closing.",
      );
      return;
    }
    const merged = mergeIncidentFields(base, draft, latest);
    setBase(latest);
    setFields(merged.fields);
    setConflicts(merged.conflicts);
    setStale(false);
    setError("");
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (unchanged && !stale) return close();
    const parsed = incidentFields.safeParse(fields);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    try {
      if (stale) return await review(parsed.data);
      const item = base
        ? await api.edit(base, parsed.data)
        : await api.create(parsed.data);
      saved(item, incident ? "Changes saved" : "Incident created");
    } catch (e) {
      if (base && e.status === 409) {
        setStale(true);
        setError(
          "Someone updated this incident. Review their changes without losing your edits.",
        );
      } else setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const key = conflicts[0];
  function choose(value) {
    change(key)(value);
    setConflicts(conflicts.slice(1));
  }

  function actionLabel() {
    if (busy) return stale ? "Loading…" : "Saving…";
    if (stale) return "Review changes";
    if (unchanged) return "Done";
    return incident ? "Save changes" : "Create incident";
  }

  return (
    <Modal
      title={
        key ? "Review changes" : incident ? "Edit incident" : "New incident"
      }
      close={close}
      busy={busy}
    >
      {key ? (
        <div className="editor" key={key}>
          <p role="status">
            You both changed <strong>{labels[key].toLowerCase()}</strong>.
            Choose which value to keep, then check the form before saving.
          </p>
          <section className="compare">
            <strong>Your draft</strong>
            <p>{fields[key]}</p>
            <button
              autoFocus
              className="outline"
              onClick={() => choose(fields[key])}
            >
              Keep mine
            </button>
          </section>
          <section className="compare">
            <strong>Saved version</strong>
            <p>{base[key]}</p>
            <button className="outline" onClick={() => choose(base[key])}>
              Use saved
            </button>
          </section>
        </div>
      ) : (
        <form onSubmit={submit}>
          <fieldset className="editor editFields" disabled={busy}>
            {reviewed && !stale && (
              <p role="status" className="reviewNote">
                {unchanged
                  ? "These details already match the saved version."
                  : "Latest changes loaded. Check the details before saving."}
              </p>
            )}
            <label className="field">
              Title
              <input
                autoFocus
                required
                maxLength={100}
                placeholder="What’s going wrong?"
                value={fields.title}
                onChange={(e) => change("title")(e.target.value)}
              />
            </label>
            <label className="field">
              Description
              <textarea
                required
                rows={4}
                maxLength={1000}
                placeholder="Who’s affected and what have you observed?"
                value={fields.description}
                onChange={(e) => change("description")(e.target.value)}
              />
            </label>
            <div className="pair">
              <Select
                label="Service"
                choices={services}
                value={fields.service}
                onChange={change("service")}
              />
              <Select
                label="Severity"
                choices={Object.entries(priorities).map(([value, label]) => ({
                  value,
                  label: value + " · " + label,
                }))}
                value={fields.priority}
                onChange={change("priority")}
              />
            </div>
            <Select
              label="Owner"
              choices={owners}
              value={fields.owner}
              onChange={change("owner")}
            />
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <div className="actions">
              <button
                type="button"
                className="outline"
                onClick={close}
                disabled={busy}
              >
                Cancel
              </button>
              <button className="primary" disabled={busy}>
                {actionLabel()}
              </button>
            </div>
          </fieldset>
        </form>
      )}
    </Modal>
  );
}
