import { useEffect, useState } from "react";
import {
  Check,
  Link2,
  Pencil,
  Clock3,
  ArrowLeft,
  MessageSquare,
  CirclePlus,
  CheckCircle2,
  RotateCcw,
  Activity,
  Send,
} from "lucide-react";
import { Service, Severity, Owner, Time, elapsed, Select } from "./common.jsx";
import {
  stages,
  nextStages,
  isResolved,
  updateFields,
} from "../shared/rules.js";
import { api } from "./api.js";

function Progress({ status }) {
  const current = stages.indexOf(status);
  return (
    <ol className="progress" aria-label="Incident progress">
      {stages.map((name, index) => (
        <li
          key={name}
          aria-current={index === current ? "step" : undefined}
          className={
            index < current ? "done" : index === current ? "current" : ""
          }
        >
          <span>
            {index < current || status === "Resolved" ? (
              <Check size={12} strokeWidth={3} />
            ) : null}
          </span>
          {name}
        </li>
      ))}
    </ol>
  );
}

export function Event({ entry }) {
  const icons = {
    "Incident reported": CirclePlus,
    "Update posted": MessageSquare,
    "Details edited": Pencil,
    Resolved: CheckCircle2,
    Reopened: RotateCcw,
  };
  const Icon = icons[entry.label] || Activity;
  return (
    <li className={"event " + (entry.label === "Resolved" ? "closed" : "")}>
      <span className="eventMark">
        <Icon size={15} />
      </span>
      <div>
        <div className="row between">
          <strong>{entry.label}</strong>
          <Time at={entry.at} />
        </div>
        <p>{entry.note}</p>
      </div>
    </li>
  );
}

// Details remounts for each incident. Keep unfinished notes scoped to that incident and tab.
function useDraft(id) {
  const key = "relay:note:" + id;
  const [note, setNote] = useState(() => {
    try {
      return sessionStorage.getItem(key) ?? "";
    } catch {
      return "";
    }
  });
  function change(value) {
    setNote(value);
    try {
      if (value) sessionStorage.setItem(key, value);
      else sessionStorage.removeItem(key);
    } catch {
      // Private browsing can disable storage. Editing still works in memory.
    }
  }
  return [note, change];
}

function UpdateForm({ item, saved, refresh }) {
  const closed = isResolved(item);
  const [status, setStatus] = useState(closed ? "Investigating" : item.status);
  const [note, setNote] = useDraft(item._id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Refresh the action after a conflicting write, but keep this operator's draft.
  useEffect(() => {
    setStatus(closed ? "Investigating" : item.status);
    setError("");
  }, [item.version, item.status, closed]);
  async function submit(e) {
    e.preventDefault();
    const parsed = updateFields.safeParse({
      status,
      note,
      version: item.version,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    try {
      const updated = await api.post(item, { status, note: parsed.data.note });
      saved(
        updated,
        closed
          ? "Incident reopened"
          : isResolved(updated)
            ? "Incident resolved"
            : "Update posted",
      );
      setNote("");
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="composer">
      <textarea
        aria-label="Update note"
        readOnly={busy}
        required
        rows={2}
        maxLength={600}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={
          closed
            ? "What prompted you to reopen this incident?"
            : "Share a finding or describe the next step…"
        }
      />
      <div className="row between">
        {closed ? (
          <span className="reopenText">
            <RotateCcw size={15} />
            Restart investigation
          </span>
        ) : (
          <Select
            label="Update status"
            hiddenLabel
            choices={nextStages(item.status)}
            value={status}
            onChange={setStatus}
          />
        )}
        <button className="primary" disabled={busy || !note.trim()}>
          <Send size={15} />
          {busy
            ? "Saving…"
            : closed
              ? "Reopen incident"
              : status === "Resolved"
                ? "Resolve incident"
                : "Post update"}
        </button>
      </div>
      {error && (
        <div role="alert" className="error">
          {error}{" "}
          <button type="button" className="link" onClick={refresh}>
            Refresh
          </button>
        </div>
      )}
    </form>
  );
}

export default function Details({ item, edit, saved, back, notify, refresh }) {
  if (!item)
    return (
      <section className="empty detail">
        <Activity />
        <h3>No incident selected</h3>
        <p>Choose an incident in the queue to view its timeline.</p>
      </section>
    );
  const closed = isResolved(item);
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        location.origin + location.pathname + "#" + item._id,
      );
      notify("Incident link copied");
    } catch {
      notify(
        "Could not copy the link. Select the incident and copy the address bar.",
      );
    }
  }
  return (
    <section className="detail" aria-label="Incident details">
      <button className="link mobileBack" onClick={back}>
        <ArrowLeft size={16} />
        Back to incidents
      </button>
      <div className="row between">
        <div className="row">
          <span className="identifier">{item._id}</span>
          <Severity level={item.priority} full />
        </div>
        <div className="row smallGap">
          <button
            aria-label="Copy incident link"
            title="Copy incident link"
            className="icon"
            onClick={copy}
          >
            <Link2 />
          </button>
          <button className="outline edit" onClick={edit}>
            <Pencil size={14} />
            Edit
          </button>
        </div>
      </div>
      <h2 tabIndex="-1" id="detail-title">
        {item.title}
      </h2>
      <p className="description">{item.description}</p>
      <dl className="metadata">
        <div>
          <dt>Service</dt>
          <dd>
            <Service name={item.service} />
          </dd>
        </div>
        <div>
          <dt>Owner</dt>
          <dd>
            <Owner name={item.owner} />
          </dd>
        </div>
        <div>
          <dt>{closed ? "Time to resolve" : "Duration"}</dt>
          <dd>
            <Clock3 size={15} />
            {elapsed(item.createdAt, item.resolvedAt || Date.now())}
          </dd>
        </div>
      </dl>
      <Progress status={item.status} />
      <div className="updates">
        <h3>{closed ? "Reopen incident" : "Post an update"}</h3>
        <UpdateForm
          item={item}
          saved={saved}
          refresh={() => refresh(item._id)}
        />
        <h3>
          Timeline <span className="count">{item.events.length}</span>
        </h3>
        <ol className="timeline">
          {[...item.events].reverse().map((entry, i) => (
            <Event entry={entry} key={item.events.length - i} />
          ))}
        </ol>
      </div>
    </section>
  );
}
