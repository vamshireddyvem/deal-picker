export const usd = (n) => (Number.isFinite(n) ? `${n < 0 ? "-" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-US")}` : "Missing");
export const pct = (n, digits = 1) => (Number.isFinite(n) ? `${(n * 100).toFixed(digits)}%` : "n/a");
export const short = (n) => `${+(n * 100).toFixed(2)}%`;
export const metricName = { flip: "return on cash", rent: "cash-on-cash" };
export const strategyName = { flip: "Fix and resell", rent: "Buy and rent" };
