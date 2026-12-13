import { api as browserDemo } from "./showcase.js";

async function request(path = "", method = "GET", body) {
  let response;
  try {
    response = await fetch("/api/incidents" + path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    throw new Error(
      "Cannot reach Relay. Check your connection and refresh before retrying.",
    );
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(
      data?.error || "Relay returned an unexpected response. Try refreshing.",
    );
    error.status = response.status;
    throw error;
  }
  return data;
}

const httpApi = {
  list: () => request(),
  create: (fields) => request("", "POST", fields),
  edit: (item, fields) =>
    request("/" + item._id, "PUT", { ...fields, version: item.version }),
  post: (item, fields) =>
    request("/" + item._id + "/updates", "POST", {
      ...fields,
      version: item.version,
    }),
};

// Vite resolves this at build time. Production and development always use Express.
export const api = import.meta.env.MODE === "showcase" ? browserDemo : httpApi;
