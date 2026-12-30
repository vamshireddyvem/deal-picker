// Creates the tables and loads the 30 sample listings. Safe to run again.
import { readFile } from "node:fs/promises";
import { close, query } from "./db.js";

const COLUMNS = ["id", "address", "city", "state", "zip", "property_type", "beds", "baths", "sqft", "year_built", "lot_sqft",
  "list_price", "arv_estimate", "repair_estimate", "rent_estimate_monthly", "days_listed", "status", "source"];

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

try {
  await query(await read("./schema.sql"));
  const listings = JSON.parse(await read("../data/properties.json"));
  const updates = COLUMNS.slice(1).map((c) => `${c} = EXCLUDED.${c}`).join(", ");
  const slots = COLUMNS.map((_, i) => `$${i + 1}`).join(", ");
  for (const l of listings) {
    await query(
      `INSERT INTO listings (${COLUMNS.join(", ")}) VALUES (${slots}) ON CONFLICT (id) DO UPDATE SET ${updates}`,
      COLUMNS.map((c) => l[c] ?? null),
    );
  }
  console.log(`Database ready with ${listings.length} listings.`);
} finally {
  await close();
}
