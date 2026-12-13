import { useState, useEffect, useRef } from "react";
import {
  Layers,
  Server,
  Activity,
  RotateCw,
  Plus,
  Keyboard,
  AlertCircle,
} from "lucide-react";
import { api } from "./api.js";
import { isResolved } from "../shared/rules.js";
import { Queue, defaults, visibleItems } from "./Queue.jsx";
import Details from "./Details.jsx";
import Editor from "./Editor.jsx";
import { Services, ActivityLog } from "./Views.jsx";
import { Modal } from "./common.jsx";

const pages = { Incidents: Layers, Services: Server, Activity };
const hashId = () => location.hash.slice(1);
function updateLocation(id = "") {
  history.replaceState(null, "", location.pathname + (id ? "#" + id : ""));
}

export default function App() {
  const [items, setItems] = useState([]);
  const [mode, setMode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState("Incidents");
  const [selected, setSelected] = useState(hashId);
  const [filters, changeFilters] = useState({
    ...defaults,
    tab: hashId() ? "All" : "Active",
  });
  const [expanded, setExpanded] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [toast, notify] = useState("");
  const [, tick] = useState(0);
  const input = useRef();
  const generation = useRef(0);
  const visible = visibleItems(items, filters);
  const item = visible.find((i) => i._id === selected) || visible[0];

  async function refresh(keepId) {
    const request = ++generation.current;
    setLoading(true);
    try {
      const data = await api.list();
      if (request !== generation.current) return;
      setMode(data.mode);
      setItems(data.incidents);
      setError("");
      const keep = data.incidents.find((row) => row._id === keepId);
      if (keep) {
        if (!visibleItems([keep], filters).length)
          changeFilters({
            ...defaults,
            tab: isResolved(keep) ? "Resolved" : "Active",
          });
        setSelected(keepId);
        updateLocation(keepId);
      }
      if (hashId() && !data.incidents.some((i) => i._id === hashId())) {
        notify("This incident is unavailable. Showing the queue.");
        setSelected("");
        updateLocation();
      }
      return keep ?? null;
    } catch (e) {
      if (request === generation.current) setError(e.message);
    } finally {
      if (request === generation.current) setLoading(false);
    }
  }
  useEffect(() => {
    refresh();
    const timer = setInterval(() => tick((x) => x + 1), 30000);
    const openHash = () => {
      setSelected(hashId());
      changeFilters({ ...defaults, tab: "All" });
      setPage("Incidents");
    };
    window.addEventListener("hashchange", openHash);
    return () => {
      clearInterval(timer);
      window.removeEventListener("hashchange", openHash);
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => notify(""), 3000);
    return () => clearTimeout(timer);
  }, [toast]);
  function setFilters(next) {
    changeFilters(next);
    setSelected("");
    updateLocation();
  }
  function go(target) {
    setPage(target);
    if (target !== "Incidents" || page !== "Incidents") setFilters(defaults);
  }
  function select(row) {
    if (page !== "Incidents")
      changeFilters({
        ...defaults,
        tab: isResolved(row) ? "Resolved" : "Active",
      });
    setPage("Incidents");
    setSelected(row._id);
    updateLocation(row._id);
    if (window.matchMedia("(max-width: 800px)").matches)
      requestAnimationFrame(() => {
        window.scrollTo(0, 0);
        document.getElementById("detail-title")?.focus({ preventScroll: true });
      });
  }
  function saved(row, message) {
    // Ignore any slower list request started before the mutation succeeded.
    generation.current++;
    setLoading(false);
    setError("");
    setItems((old) => [row, ...old.filter((i) => i._id !== row._id)]);
    const keep =
      page === "Incidents" &&
      visibleItems([row], filters).length &&
      dialog !== "new";
    if (!keep)
      changeFilters({
        ...defaults,
        tab: isResolved(row) ? "Resolved" : "Active",
      });
    select(row);
    setDialog(null);
    notify(message);
  }
  useEffect(() => {
    function shortcut(e) {
      if (
        dialog ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.target.matches("input,textarea,select")
      )
        return;
      if (e.key === "/" && page === "Incidents") {
        e.preventDefault();
        setSelected("");
        updateLocation();
        requestAnimationFrame(() => input.current?.focus());
      }
      if (e.key.toLowerCase() === "n" && mode) setDialog("new");
      if (e.key === "?") setDialog("keys");
      if (e.key === "Escape") {
        setSelected("");
        updateLocation();
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [dialog, mode, page]);

  return (
    <>
      <header>
        <div className="wrap top">
          <div className="brand">
            <img src="/relay.svg" width="34" height="34" alt="" />
            Relay
          </div>
          <nav aria-label="Workspace">
            {Object.entries(pages).map(([label, Icon]) => (
              <button
                key={label}
                onClick={() => go(label)}
                aria-current={label === page ? "page" : undefined}
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
          </nav>
          <div className="row utilities">
            {mode === "browser" ? (
              <button
                className="mode link"
                onClick={() => setDialog("demo")}
                title="About this demo and reset options"
              >
                <span className="led" /> Browser demo
              </button>
            ) : (
              <span
                className="mode"
                title={
                  mode === "demo"
                    ? "Sample data resets on server restart"
                    : "Local incident workspace"
                }
              >
                <span className={"led " + (error ? "offline" : "")} />
                {error
                  ? "Offline"
                  : mode === "demo"
                    ? "Demo workspace"
                    : mode
                      ? "Connected"
                      : "Connecting"}
              </span>
            )}
            <button
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts"
              className="icon"
              onClick={() => setDialog("keys")}
            >
              <Keyboard />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="row between heading">
          <h1>{page}</h1>
          <div className="row">
            <button
              className="icon outline"
              aria-label="Refresh incidents"
              title="Refresh incidents"
              disabled={loading}
              onClick={() =>
                refresh(
                  page === "Incidents" &&
                    (selected ||
                      window.matchMedia("(min-width: 801px)").matches)
                    ? item?._id
                    : undefined,
                )
              }
            >
              <RotateCw size={17} />
            </button>
            <button
              className="primary"
              disabled={!mode}
              onClick={() => setDialog("new")}
            >
              <Plus size={18} />
              New incident
            </button>
          </div>
        </div>
        {error && (
          <div className="banner" role="alert">
            <AlertCircle size={18} />
            {error}
            <button className="link" onClick={() => refresh()}>
              Retry
            </button>
          </div>
        )}
        {!mode && loading && (
          <div role="status" className="panel waiting">
            Loading incidents…
          </div>
        )}
        {mode && page === "Incidents" && (
          <div className={"desk panel " + (selected && item ? "opened" : "")}>
            <Queue
              items={items}
              visible={visible}
              selection={item}
              filters={filters}
              setFilters={setFilters}
              select={select}
              input={input}
              expanded={expanded}
              toggle={() => setExpanded(!expanded)}
              reset={() => setFilters({ ...defaults, tab: "All" })}
            />
            <Details
              key={item?._id}
              item={item}
              back={() => setFilters(filters)}
              edit={() => setDialog(item)}
              saved={saved}
              notify={notify}
              refresh={refresh}
            />
          </div>
        )}
        {mode && page === "Services" && (
          <Services
            items={items}
            filter={(service) => {
              setPage("Incidents");
              setFilters({ ...defaults, tab: "All", service });
              setExpanded(true);
            }}
          />
        )}
        {mode && page === "Activity" && (
          <ActivityLog items={items} select={select} />
        )}
      </main>
      {dialog === "demo" ? (
        <Modal title="Browser demo" close={() => setDialog(null)}>
          <div className="editor">
            <p>
              This sample workspace saves changes in this browser only. Use
              fictional data. Open the same incident in two tabs to try conflict
              recovery.
            </p>
            <p>
              Resetting restores all nine examples and clears your changes in
              this browser and drafts in this tab.
            </p>
            <div className="actions">
              <button className="outline" onClick={() => setDialog(null)}>
                Cancel
              </button>
              <button
                className="primary"
                onClick={() =>
                  api.reset().catch((e) => {
                    setDialog(null);
                    setError(e.message);
                  })
                }
              >
                Reset demo
              </button>
            </div>
          </div>
        </Modal>
      ) : dialog === "keys" ? (
        <Modal title="Keyboard shortcuts" close={() => setDialog(null)}>
          <dl className="shortcuts">
            {[
              ["/", "Search incidents"],
              ["N", "Report an incident"],
              ["?", "Show shortcuts"],
              ["Esc", "Close dialog or return to queue"],
            ].map(([key, text]) => (
              <div className="row between" key={key}>
                <dt>{text}</dt>
                <dd>
                  <kbd>{key}</kbd>
                </dd>
              </div>
            ))}
          </dl>
        </Modal>
      ) : (
        dialog && (
          <Editor
            close={() => setDialog(null)}
            incident={dialog === "new" ? null : dialog}
            refresh={refresh}
            saved={saved}
          />
        )
      )}
      <div role="status" className={"toast " + (toast ? "shown" : "")}>
        {toast}
      </div>
    </>
  );
}
