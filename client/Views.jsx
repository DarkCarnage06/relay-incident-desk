import { ChevronRight, CheckCircle2, CircleAlert } from "lucide-react";
import { services, isResolved } from "../shared/rules.js";
import { Service, Time, Severity } from "./common.jsx";

export function Services({ items, filter }) {
  return (
    <section aria-label="Service directory" className="panel directory">
      <div className="serviceRow tableHead">
        <span>Service</span>
        <span>Active incidents</span>
        <span>Highest severity</span>
        <span>Last change</span>
      </div>
      {services.map((name) => {
        const matching = items.filter((i) => i.service === name);
        const open = matching.filter((i) => !isResolved(i));
        return (
          <button
            className="serviceRow"
            key={name}
            onClick={() => filter(name)}
          >
            <Service name={name} />
            <span className={open.length ? "inline" : "inline quiet"}>
              {open.length ? (
                <CircleAlert size={16} />
              ) : (
                <CheckCircle2 size={16} />
              )}
              {open.length} active
            </span>
            <span>
              {open.length ? (
                <Severity level={open.map((i) => i.priority).sort()[0]} full />
              ) : (
                "None"
              )}
            </span>
            <span>
              {matching.length ? (
                <Time at={matching[0].updatedAt} />
              ) : (
                "No reports"
              )}
            </span>
            <ChevronRight size={17} />
          </button>
        );
      })}
    </section>
  );
}

export function ActivityLog({ items, select }) {
  const events = items
    .flatMap((item) =>
      item.events.map((entry, index) => ({ entry, item, index })),
    )
    .sort((a, b) => new Date(b.entry.at) - new Date(a.entry.at));
  if (!events.length)
    return (
      <p className="panel empty">
        Activity appears here when you report an incident.
      </p>
    );
  return (
    <section aria-label="Workspace activity" className="panel log">
      {events.map(({ entry, item, index }) => (
        <button
          className="logRow"
          key={item._id + ":" + index}
          onClick={() => select(item)}
        >
          <div className="row">
            <span className="identifier">{item._id}</span>
            <Time at={entry.at} />
          </div>
          <div>
            <strong>{item.title}</strong>
            <p>
              {entry.label} · {entry.note}
            </p>
          </div>
          <ChevronRight size={18} />
        </button>
      ))}
    </section>
  );
}
