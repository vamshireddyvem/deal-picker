import pg from "pg";

let pool;

/** One small pool per process. It opens on first use so the app can be imported without a database. */
export function query(text, params) {
  if (!pool) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
    pool.on("error", (err) => console.error("Idle database connection failed:", err.message));
  }
  return pool.query(text, params);
}

export async function close() {
  await pool?.end();
  pool = undefined;
}
