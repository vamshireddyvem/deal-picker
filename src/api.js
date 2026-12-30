async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, { ...options, headers: { "Content-Type": "application/json" } });
  } catch {
    throw new Error("You seem to be offline. Check your connection and try again.");
  }
  if (res.status === 204) return null;
  const body = await res.json().catch(() => null);
  if (!res.ok || body === null) throw new Error(body?.error ?? "The server didn't respond. Try again.");
  return body;
}

export const api = {
  listings: () => request("/listings"),
  me: () => request("/me"),
  savePick: (id, note) => request(`/me/picks/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify({ note }) }),
  removePick: (id) => request(`/me/picks/${encodeURIComponent(id)}`, { method: "DELETE" }),
  saveAssumptions: (a) => request("/me/assumptions", { method: "PUT", body: JSON.stringify(a) }),
};
