import { useState } from "react";
import {
  incidentFields,
  services,
  priorities,
  owners,
} from "../shared/rules.js";
import { Modal, Select } from "./common.jsx";
import { api } from "./api.js";

export default function Editor({ incident, close, saved }) {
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
  async function submit(e) {
    e.preventDefault();
    const parsed = incidentFields.safeParse(fields);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    try {
      const item = incident
        ? await api.edit(incident, parsed.data)
        : await api.create(parsed.data);
      saved(item, incident ? "Changes saved" : "Incident created");
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <Modal
      title={incident ? "Edit incident" : "New incident"}
      close={close}
      busy={busy}
    >
      <form className="editor" onSubmit={submit}>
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
            {busy ? "Saving…" : incident ? "Save changes" : "Create incident"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
