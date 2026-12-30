// Runs against a real Postgres. Set TEST_DATABASE_URL to a database that `npm run db:setup` has loaded.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEFAULTS } from "../shared/deals.js";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("API", () => {
  let server, base, close;
  const call = (path, { cookie, method = "GET", body } = {}) =>
    fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json", ...(cookie && { cookie }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  const visit = async () => (await call("/api/me")).headers.get("set-cookie").split(";")[0];

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ close } = await import("./db.js"));
    const { default: app } = await import("./app.js");
    await new Promise((done) => (server = app.listen(0, done)));
    base = `http://localhost:${server.address().port}`;
  });
  afterAll(async () => {
    server?.close();
    await close?.();
  });

  it("returns listings with numeric prices", async () => {
    const rows = await (await call("/api/listings")).json();
    expect(rows).toHaveLength(30);
    expect(rows[0].list_price).toBe(156000);
  });

  it("saves, updates, and removes a pick", async () => {
    const cookie = await visit();
    await call("/api/me/picks/P004", { cookie, method: "PUT", body: { note: "Call the agent" } });
    expect((await (await call("/api/me", { cookie })).json()).picks).toEqual([{ listing_id: "P004", note: "Call the agent" }]);
    await call("/api/me/picks/P004", { cookie, method: "DELETE" });
    expect((await (await call("/api/me", { cookie })).json()).picks).toEqual([]);
  });

  it("keeps visitors separate", async () => {
    const [maya, other] = [await visit(), await visit()];
    await call("/api/me/picks/P021", { cookie: maya, method: "PUT", body: {} });
    expect((await (await call("/api/me", { cookie: other })).json()).picks).toEqual([]);
  });

  it("rejects bad input", async () => {
    const cookie = await visit();
    expect((await call("/api/me/picks/NOPE", { cookie, method: "PUT", body: {} })).status).toBe(404);
    expect((await call("/api/me/picks/P001", { cookie, method: "PUT", body: { note: "x".repeat(501) } })).status).toBe(400);
    expect((await call("/api/me/assumptions", { cookie, method: "PUT", body: { loanRate: 9 } })).status).toBe(400);
  });

  it("remembers assumptions", async () => {
    const cookie = await visit();
    await call("/api/me/assumptions", { cookie, method: "PUT", body: { ...DEFAULTS, holdMonths: 9 } });
    expect((await (await call("/api/me", { cookie })).json()).assumptions.holdMonths).toBe(9);
  });
});
