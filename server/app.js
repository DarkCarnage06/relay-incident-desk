import express from "express";
import { fileURLToPath } from "node:url";
import {
  incidentFields,
  editFields,
  updateFields,
  incidentId,
} from "../shared/rules.js";
import { openIncident, reviseIncident, RequestError } from "./domain.js";

function validate(schema, input) {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const name = first.path[0] || "Request";
    throw new RequestError(400, name + ": " + first.message);
  }
  return parsed.data;
}

export function createApp(store) {
  const app = express();
  app.disable("x-powered-by");
  app.use(
    "/api",
    (req, res, next) => {
      res.set("Cache-Control", "no-store");
      if (["POST", "PUT"].includes(req.method) && !req.is("application/json")) {
        return next(new RequestError(415, "Send a JSON request body."));
      }
      next();
    },
    express.json({ limit: "16kb" }),
  );
  app.get("/api/incidents", async (req, res) => {
    res.json({ mode: store.kind, incidents: await store.list() });
  });
  app.post("/api/incidents", async (req, res) => {
    const incident = openIncident(validate(incidentFields, req.body));
    await store.insert(incident);
    res.status(201).json(incident);
  });

  function change(schema) {
    return async (req, res) => {
      const id = validate(incidentId, req.params.id);
      const input = validate(schema, req.body);
      const current = await store.get(id);
      if (!current) throw new RequestError(404, "Incident not found.");
      const conflict = new RequestError(
        409,
        "Someone updated this incident. Refresh and review the latest version.",
      );
      if (current.version !== input.version) throw conflict;
      const updated = reviseIncident(current, input);
      if (!(await store.replace(updated, input.version))) throw conflict;
      res.json(updated);
    };
  }
  app.put("/api/incidents/:id", change(editFields));
  app.post("/api/incidents/:id/updates", change(updateFields));
  app.use("/api", (_req, res) =>
    res.status(404).json({ error: "Unknown API endpoint." }),
  );
  app.use(express.static(fileURLToPath(new URL("../dist", import.meta.url))));
  app.use((error, _req, res, _next) => {
    if (error instanceof RequestError)
      return res.status(error.status).json({ error: error.message });
    if (error.type === "entity.too.large")
      return res.status(413).json({ error: "Request body is too large." });
    if (error.type === "entity.parse.failed")
      return res.status(400).json({ error: "Invalid JSON." });
    if (error.code === 11000)
      return res
        .status(409)
        .json({ error: "Duplicate incident ID. Please try again." });
    console.error("Request failed:", error.name);
    res
      .status(503)
      .json({
        error:
          "Storage unavailable. Refresh and check the incident before retrying.",
      });
  });
  return app;
}
