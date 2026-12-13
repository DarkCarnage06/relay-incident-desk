import { Search, SlidersHorizontal, X, Inbox } from "lucide-react";
import { isResolved, services, priorities, owners } from "../shared/rules.js";
import { Time, Severity, Status, Select } from "./common.jsx";

export const defaults = {
  tab: "Active",
  search: "",
  priority: "",
  owner: "",
  service: "",
};
export function visibleItems(items, filters) {
  const words = filters.search.trim().toLowerCase().split(/\s+/);
  return items.filter((item) => {
    if (
      filters.tab !== "All" &&
      isResolved(item) !== (filters.tab === "Resolved")
    )
      return false;
    if (
      ["priority", "service", "owner"].some(
        (key) => filters[key] && filters[key] !== item[key],
      )
    )
      return false;
    const text = [
      item._id,
      item.title,
      item.service,
      item.priority,
      item.owner,
      item.status,
      item.description,
    ]
      .join(" ")
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

export function Queue({
  items,
  visible,
  filters,
  setFilters,
  expanded,
  toggle,
  selection,
  select,
  reset,
  input,
}) {
  const activeCount = items.filter((i) => !isResolved(i)).length;
  const counts = {
    Active: activeCount,
    Resolved: items.length - activeCount,
    All: items.length,
  };
  const change = (field, value) => setFilters({ ...filters, [field]: value });
  const filtering = filters.priority || filters.owner || filters.service;
  return (
    <section aria-label="Incident queue" className="queue">
      <div className="tabs">
        {Object.entries(counts).map(([name, count]) => (
          <button
            key={name}
            aria-pressed={filters.tab === name}
            onClick={() => change("tab", name)}
          >
            {name} <span>{count}</span>
          </button>
        ))}
      </div>
      <div className="tools">
        <label className="search">
          <Search size={17} />
          <input
            type="search"
            aria-label="Search incidents"
            ref={input}
            placeholder="Search incidents…"
            value={filters.search}
            onChange={(e) => change("search", e.target.value)}
          />
          {!filters.search && <kbd>/</kbd>}
        </label>
        <button
          className={"outline filter " + (filtering ? "applied" : "")}
          onClick={toggle}
          aria-expanded={expanded}
          aria-label="Filters"
        >
          <SlidersHorizontal size={16} />
          Filters
        </button>
      </div>
      {expanded && (
        <div className="filterFields">
          <Select
            label="Filter by severity"
            hiddenLabel
            value={filters.priority}
            choices={[
              { value: "", label: "All severities" },
              ...Object.keys(priorities),
            ]}
            onChange={(v) => change("priority", v)}
          />
          <Select
            label="Filter by service"
            hiddenLabel
            value={filters.service}
            choices={[{ value: "", label: "All services" }, ...services]}
            onChange={(v) => change("service", v)}
          />
          <Select
            label="Filter by owner"
            hiddenLabel
            value={filters.owner}
            choices={[{ value: "", label: "All owners" }, ...owners]}
            onChange={(v) => change("owner", v)}
          />
          <button onClick={reset} className="link">
            <X size={14} />
            Clear filters
          </button>
        </div>
      )}
      {!expanded && filtering && (
        <button className="link reset" onClick={reset}>
          <X size={14} />
          Clear filters
        </button>
      )}
      <div className="results">
        {visible.map((item) => (
          <button
            key={item._id}
            className="incident"
            aria-current={selection?._id === item._id ? "true" : undefined}
            onClick={() => select(item)}
          >
            <span className="row between">
              <span className="row">
                <Severity level={item.priority} />
                <span className="identifier">{item._id}</span>
              </span>
              <Time at={item.updatedAt} />
            </span>
            <strong>{item.title}</strong>
            <span className="queueInfo">
              <Status name={item.status} />
              <span className="dot" />
              {item.service}
            </span>
          </button>
        ))}
        {!visible.length && (
          <div className="empty">
            <Inbox />
            <h3>
              {items.length ? "No matching incidents" : "No incidents yet"}
            </h3>
            {items.length ? (
              <button onClick={reset} className="link">
                Show all incidents
              </button>
            ) : (
              <p>Use New incident to start a report.</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
