import { once } from "node:events";
import { createApp } from "../server/app.js";
import { memoryStore } from "../server/store.js";

export const valid = {
  title: "Elevated request latency",
  description: "Customers report a slow checkout.",
  priority: "P1",
  service: "Payments",
  owner: "Maya Patel",
};

export async function serve(t, store = memoryStore()) {
  const server = createApp(store).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return async function request(
    path = "",
    method = "GET",
    body,
    contentType = "application/json",
  ) {
    const response = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/incidents" + path,
      {
        method,
        headers: { "Content-Type": contentType },
        body: typeof body === "string" ? body : JSON.stringify(body),
      },
    );
    return { status: response.status, data: await response.json() };
  };
}
