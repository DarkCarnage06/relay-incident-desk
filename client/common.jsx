import { useRef, useEffect } from "react";
import {
  CheckCircle2,
  ScanSearch,
  Crosshair,
  Activity,
  UserRound,
  CreditCard,
  Network,
  KeyRound,
  Bell,
  Search,
  Database,
  X,
  ChevronDown,
} from "lucide-react";
import { priorities } from "../shared/rules.js";

const statusIcons = {
  Investigating: ScanSearch,
  Identified: Crosshair,
  Monitoring: Activity,
  Resolved: CheckCircle2,
};
const serviceIcons = {
  Payments: CreditCard,
  "API Gateway": Network,
  Authentication: KeyRound,
  Notifications: Bell,
  Search,
  Storage: Database,
};

export function Service({ name }) {
  const Icon = serviceIcons[name];
  return (
    <span className="inline">
      <Icon size={16} />
      {name}
    </span>
  );
}

export function Status({ name }) {
  const Icon = statusIcons[name];
  return (
    <span className={"status " + name}>
      <Icon size={14} />
      {name}
    </span>
  );
}

export function Severity({ level, full = false }) {
  return (
    <span className={"severity " + level} title={priorities[level]}>
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={i}
            x={i * 3.5}
            y={10 - i * 3}
            width="2.6"
            height={4 + 3 * i}
            rx=".75"
            fill="currentColor"
            opacity={i <= 4 - Number(level[1]) ? 1 : 0.23}
          />
        ))}
      </svg>
      {level}
      {full ? " · " + priorities[level] : ""}
    </span>
  );
}

export function Owner({ name }) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("");
  return (
    <span className="inline">
      <span className={"avatar " + initials} aria-hidden="true">
        {name === "Unassigned" ? <UserRound size={13} /> : initials}
      </span>
      {name}
    </span>
  );
}

export function elapsed(start, end = Date.now()) {
  const minutes = Math.max(
    0,
    Math.floor((new Date(end) - new Date(start)) / 60000),
  );
  if (minutes < 60) return minutes + "m";
  if (minutes < 1440)
    return Math.floor(minutes / 60) + "h " + (minutes % 60) + "m";
  return (
    Math.floor(minutes / 1440) + "d " + Math.floor((minutes % 1440) / 60) + "h"
  );
}
export function Time({ at, clock = false }) {
  const date = new Date(at);
  const age = elapsed(at).split(" ")[0];
  const display = clock
    ? date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    : age === "0m"
      ? "Now"
      : age + " ago";
  return (
    <time dateTime={at} title={date.toLocaleString()}>
      {display}
    </time>
  );
}

export function Select({
  label,
  choices,
  value,
  onChange,
  hiddenLabel = false,
  ...props
}) {
  return (
    <label className="field">
      <span className={hiddenLabel ? "sr-only" : ""}>{label}</span>
      <span className="select">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          {...props}
        >
          {choices.map((choice) =>
            typeof choice === "string" ? (
              <option key={choice}>{choice}</option>
            ) : (
              <option key={choice.value} value={choice.value}>
                {choice.label}
              </option>
            ),
          )}
        </select>
        <ChevronDown size={15} />
      </span>
    </label>
  );
}

export function Modal({ title, close, children, busy = false }) {
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      aria-labelledby="dialog-title"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="row between">
        <h2 id="dialog-title">{title}</h2>
        <button
          className="icon"
          aria-label="Close"
          onClick={close}
          disabled={busy}
        >
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
