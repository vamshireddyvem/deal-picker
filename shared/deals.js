// All deal math lives here. The React app and the Node API both import this file,
// so the numbers on screen and the rules on the server can't drift apart.

/** Every assumption is visible in the product and editable. `pct` values are decimals. */
export const ASSUMPTIONS = {
  buyClosingPct:  { value: 0.02,  min: 0,    max: 0.1,  pct: true, group: "both", label: "Buying costs", help: "of the price" },
  sellCostPct:    { value: 0.08,  min: 0,    max: 0.2,  pct: true, group: "flip", label: "Selling costs", help: "of the resale value: agents and closing" },
  holdMonths:     { value: 6,     min: 0,    max: 36,   group: "flip", label: "Months owned", help: "from purchase to resale" },
  holdMonthlyPct: { value: 0.005, min: 0,    max: 0.05, pct: true, group: "flip", label: "Holding cost per month", help: "of the price: taxes, insurance, utilities" },
  maxOfferPct:    { value: 0.7,   min: 0.3,  max: 1,    pct: true, group: "flip", label: "Max offer rule", help: "of resale value, minus repairs" },
  vacancyPct:     { value: 0.05,  min: 0,    max: 0.5,  pct: true, group: "rent", label: "Empty months", help: "of yearly rent" },
  operatingPct:   { value: 0.4,   min: 0,    max: 0.9,  pct: true, group: "rent", label: "Running costs", help: "of collected rent: taxes, insurance, upkeep, management" },
  downPct:        { value: 0.25,  min: 0.05, max: 1,    pct: true, group: "rent", label: "Down payment", help: "of the price" },
  loanRate:       { value: 0.07,  min: 0,    max: 0.2,  pct: true, group: "rent", label: "Loan rate", help: "per year" },
  loanYears:      { value: 30,    min: 5,    max: 40,   group: "rent", label: "Loan length", help: "years" },
};

export const DEFAULTS = Object.fromEntries(Object.entries(ASSUMPTIONS).map(([k, a]) => [k, a.value]));

export const RULES = {
  minProfit: 25000,
  minCashOnCash: 0.08,
  minMonthlyCash: 200,
  stress: { repairs: 0.2, resale: 0.1, rent: 0.1 },
  highResaleRatio: 1.8,
  minSqftPerBed: 250,
};

/** Returns { value } with a complete, valid set of assumptions, or { error }. */
export function parseAssumptions(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { error: "Send an object of assumptions." };
  const value = {};
  for (const [key, a] of Object.entries(ASSUMPTIONS)) {
    const v = input[key] ?? a.value;
    if (typeof v !== "number" || !Number.isFinite(v) || v < a.min || v > a.max) {
      const show = (n) => (a.pct ? `${n * 100}%` : n);
      return { error: `${a.label} must be between ${show(a.min)} and ${show(a.max)}.` };
    }
    value[key] = v;
  }
  return { value };
}

export function flip(l, a = DEFAULTS) {
  const closing = l.list_price * a.buyClosingPct;
  const holding = l.list_price * a.holdMonthlyPct * a.holdMonths;
  const selling = l.arv_estimate * a.sellCostPct;
  const cashIn = l.list_price + l.repair_estimate + closing + holding;
  const profit = l.arv_estimate - selling - cashIn;
  return {
    closing, holding, selling, cashIn, profit,
    roi: profit / cashIn,
    maxOffer: l.arv_estimate * a.maxOfferPct - l.repair_estimate,
    breakEvenResale: cashIn / (1 - a.sellCostPct),
  };
}

export function monthlyPayment(principal, rate, years) {
  const n = years * 12;
  const r = rate / 12;
  return r === 0 ? principal / n : (principal * r) / (1 - (1 + r) ** -n);
}

export function rent(l, a = DEFAULTS) {
  const closing = l.list_price * a.buyClosingPct;
  const totalCost = l.list_price + l.repair_estimate + closing;
  const gross = l.rent_estimate_monthly;
  const vacancy = gross * a.vacancyPct;
  const operating = (gross - vacancy) * a.operatingPct;
  const noi = (gross - vacancy - operating) * 12;
  const downPayment = l.list_price * a.downPct;
  const loan = l.list_price - downPayment;
  const payment = monthlyPayment(loan, a.loanRate, a.loanYears);
  const cashIn = downPayment + l.repair_estimate + closing;
  const monthlyCash = noi / 12 - payment;
  return {
    closing, totalCost, gross, vacancy, operating, noi, downPayment, loan, payment, cashIn, monthlyCash,
    capRate: noi / totalCost,
    cashOnCash: (monthlyCash * 12) / cashIn,
  };
}

/** What if the estimates are wrong? Each change is a decimal: repairs go up, resale and rent go down. */
export function stressed(l, { repairs = 0, resale = 0, rent = 0 }) {
  return {
    ...l,
    repair_estimate: l.repair_estimate * (1 + repairs),
    arv_estimate: l.arv_estimate * (1 - resale),
    rent_estimate_monthly: l.rent_estimate_monthly * (1 - rent),
  };
}

const usd = (n) => `${n < 0 ? "-" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
const isBad = (n) => typeof n !== "number" || !Number.isFinite(n) || n <= 0;

/** Suspicious numbers are flagged for a person. They are never silently fixed, hidden, or down-ranked. */
export function riskFlags(l, strategy, a = DEFAULTS) {
  const flags = [];
  const needed = [l.list_price, l.repair_estimate, strategy === "flip" ? l.arv_estimate : l.rent_estimate_monthly];
  if (needed.some(isBad)) return ["A price or estimate is missing, so this deal can't be scored."];
  const ratio = l.arv_estimate / l.list_price;
  if (strategy === "flip" && ratio > RULES.highResaleRatio) {
    flags.push(`The resale estimate is ${ratio.toFixed(1)}x the price, which is unusually high. You break even at ${usd(flip(l, a).breakEvenResale)}, so check recent sales nearby.`);
  }
  if (l.sqft / l.beds < RULES.minSqftPerBed) {
    flags.push(`Only ${Math.round(l.sqft / l.beds)} sqft per bedroom. The size or bedroom count may be wrong.`);
  }
  if (l.beds >= 5 && l.baths < 2) flags.push(`${l.beds} bedrooms but ${l.baths} bathrooms. Confirm the layout.`);
  return flags;
}

export function evaluate(l, strategy, a = DEFAULTS) {
  const s = RULES.stress;
  const bad = stressed(l, s);
  const numbers = strategy === "flip" ? flip(l, a) : rent(l, a);
  const risks = riskFlags(l, strategy, a);
  let checks, metric, viable;
  if (strategy === "flip") {
    const worst = flip(bad, a).profit;
    metric = numbers.roi;
    viable = numbers.profit > 0;
    checks = [
      { pass: l.list_price <= numbers.maxOffer, label: "Priced at or under the max offer", detail: `${usd(l.list_price)} price, ${usd(numbers.maxOffer)} max offer` },
      { pass: numbers.profit >= RULES.minProfit, label: `Makes at least ${usd(RULES.minProfit)}`, detail: `${usd(numbers.profit)} profit` },
      { pass: worst > 0, label: "Survives a bad outcome", detail: `${usd(worst)} profit if repairs run 20% over and it resells for 10% less` },
    ];
  } else {
    const worst = rent(bad, a).monthlyCash;
    metric = numbers.cashOnCash;
    viable = numbers.monthlyCash > 0;
    checks = [
      { pass: numbers.cashOnCash >= RULES.minCashOnCash, label: "Returns at least 8% a year on cash", detail: `${(numbers.cashOnCash * 100).toFixed(1)}% cash-on-cash` },
      { pass: numbers.monthlyCash >= RULES.minMonthlyCash, label: `Leaves at least ${usd(RULES.minMonthlyCash)} a month`, detail: `${usd(numbers.monthlyCash)} a month after the loan` },
      { pass: worst > 0, label: "Survives a bad outcome", detail: `${usd(worst)} a month if rent comes in 10% lower` },
    ];
  }
  if (!Number.isFinite(metric) || isBad(l.list_price) || risks.some((r) => r.includes("missing"))) {
    metric = -Infinity;
    viable = false;
    checks = checks.map((c) => ({ ...c, pass: false, detail: "Not enough data" }));
  }
  const verdict = !viable ? "Skip" : checks.every((c) => c.pass) ? "Look closer" : "Maybe";
  return { listing: l, strategy, numbers, metric, checks, risks, verdict };
}

const TIER = { "Look closer": 0, Maybe: 1, Skip: 2 };

/** Verdict first, then the return. No blended score, so the order can always be explained. */
export function rank(listings, strategy, a = DEFAULTS, { includePending = false } = {}) {
  return listings
    .filter((l) => includePending || l.status !== "Pending")
    .map((l) => evaluate(l, strategy, a))
    .sort((x, y) => TIER[x.verdict] - TIER[y.verdict] || (y.metric > x.metric ? 1 : y.metric < x.metric ? -1 : x.listing.id.localeCompare(y.listing.id)));
}
