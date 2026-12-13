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
    throw new Error(
      data?.error || "Relay returned an unexpected response. Try refreshing.",
    );
  }
  return data;
}

export const api = {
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
