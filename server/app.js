import { randomUUID } from "node:crypto";
import express from "express";
import { DEFAULTS, parseAssumptions } from "../shared/deals.js";
import { query } from "./db.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_NOTE = 500;

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", async (_req, res) => {
  await query("SELECT 1");
  res.json({ ok: true });
});

app.get("/api/listings", async (_req, res) => {
  const { rows } = await query("SELECT * FROM listings ORDER BY id");
  res.json(rows);
});

// Everything below belongs to one anonymous visitor, identified by a cookie scripts can't read.
app.use("/api/me", (req, res, next) => {
  const found = /(?:^|;\s*)visitor=([^;]+)/.exec(req.headers.cookie ?? "")?.[1];
  req.visitor = UUID.test(found ?? "") ? found : randomUUID();
  if (req.visitor !== found) {
    res.cookie("visitor", req.visitor, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 365 * 24 * 3600 * 1000, path: "/",
    });
  }
  res.set("Cache-Control", "no-store");
  next();
});

app.get("/api/me", async (req, res) => {
  const [picks, saved] = await Promise.all([
    query("SELECT listing_id, note FROM picks WHERE visitor_id = $1 ORDER BY created_at", [req.visitor]),
    query("SELECT settings FROM assumptions WHERE visitor_id = $1", [req.visitor]),
  ]);
  res.json({ picks: picks.rows, assumptions: parseAssumptions(saved.rows[0]?.settings ?? {}).value ?? DEFAULTS });
});

app.put("/api/me/picks/:id", async (req, res) => {
  const note = req.body?.note ?? "";
  if (typeof note !== "string" || note.length > MAX_NOTE) {
    return res.status(400).json({ error: `Notes can be up to ${MAX_NOTE} characters.` });
  }
  const { rows } = await query(
    `INSERT INTO picks (visitor_id, listing_id, note) SELECT $1, id, $3 FROM listings WHERE id = $2
     ON CONFLICT (visitor_id, listing_id) DO UPDATE SET note = EXCLUDED.note
     RETURNING listing_id, note`,
    [req.visitor, req.params.id, note],
  );
  if (!rows.length) return res.status(404).json({ error: "That listing doesn't exist." });
  res.json(rows[0]);
});

app.delete("/api/me/picks/:id", async (req, res) => {
  await query("DELETE FROM picks WHERE visitor_id = $1 AND listing_id = $2", [req.visitor, req.params.id]);
  res.status(204).end();
});

app.put("/api/me/assumptions", async (req, res) => {
  const { value, error } = parseAssumptions(req.body);
  if (error) return res.status(400).json({ error });
  await query(
    `INSERT INTO assumptions (visitor_id, settings) VALUES ($1, $2)
     ON CONFLICT (visitor_id) DO UPDATE SET settings = EXCLUDED.settings, updated_at = now()`,
    [req.visitor, value],
  );
  res.json(value);
});

app.use("/api", (_req, res) => res.status(404).json({ error: "Not found." }));

app.use((err, _req, res, _next) => {
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? "Something went wrong on our side. Try again." : "That request couldn't be read." });
});

export default app;
