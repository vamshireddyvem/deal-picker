import { describe, expect, it } from "vitest";
import all from "../data/properties.json";
import { DEFAULTS, evaluate, flip, monthlyPayment, parseAssumptions, rank, rent, riskFlags, stressed } from "./deals.js";

const base = { ...all[0], id: "T1", list_price: 100000, repair_estimate: 20000, arv_estimate: 170000, rent_estimate_monthly: 2000, beds: 3, baths: 2, sqft: 1500, status: "Active" };
const byId = (id) => all.find((l) => l.id === id);

describe("fix-and-resell math, worked by hand", () => {
  const f = flip(base);
  it("adds up cash in", () => expect(f.cashIn).toBeCloseTo(125000)); // 100k + 20k + 2k closing + 3k holding
  it("subtracts selling costs from profit", () => expect(f.profit).toBeCloseTo(31400)); // 170k - 13.6k - 125k
  it("divides profit by cash in", () => expect(f.roi).toBeCloseTo(0.2512));
  it("applies the max offer rule", () => expect(f.maxOffer).toBeCloseTo(99000)); // 70% x 170k - 20k
  it("finds the resale price where profit is zero", () => {
    expect(flip({ ...base, arv_estimate: f.breakEvenResale }).profit).toBeCloseTo(0);
  });
});

describe("buy-and-rent math, worked by hand", () => {
  const r = rent(base);
  it("matches a published loan payment", () => expect(monthlyPayment(100000, 0.07, 30)).toBeCloseTo(665.3, 1));
  it("handles a 0% loan", () => expect(monthlyPayment(36000, 0, 10)).toBeCloseTo(300));
  it("computes yearly income before the loan", () => expect(r.noi).toBeCloseTo(13680)); // 24,000 x .95 x .60
  it("uses total cost for cap rate", () => expect(r.capRate).toBeCloseTo(13680 / 122000));
  it("uses only cash in for cash-on-cash", () => {
    expect(r.cashIn).toBeCloseTo(47000); // 25k + 20k + 2k
    expect(r.cashOnCash).toBeCloseTo(0.1637, 3); // (13,680 - 12 x 498.98) / 47,000
  });
});

describe("ranking rules", () => {
  it("skips a deal that loses money", () => expect(evaluate(byId("P010"), "flip").verdict).toBe("Skip"));
  it("needs all three checks for Look closer", () => {
    for (const r of rank(all, "flip")) if (r.verdict === "Look closer") expect(r.checks.every((c) => c.pass)).toBe(true);
  });
  it("orders by verdict, then by return", () => {
    const tier = { "Look closer": 0, Maybe: 1, Skip: 2 };
    for (const s of ["flip", "rent"]) {
      const r = rank(all, s);
      for (let i = 1; i < r.length; i++) {
        const step = tier[r[i].verdict] - tier[r[i - 1].verdict];
        expect(step > 0 || (step === 0 && r[i].metric <= r[i - 1].metric)).toBe(true);
      }
    }
  });
  it("ranks the two strategies differently", () => {
    expect(rank(all, "flip").map((r) => r.listing.id)).not.toEqual(rank(all, "rent").map((r) => r.listing.id));
  });
  it("leaves out pending listings unless asked", () => {
    expect(rank(all, "flip").some((r) => r.listing.status === "Pending")).toBe(false);
    expect(rank(all, "flip", DEFAULTS, { includePending: true })).toHaveLength(all.length);
  });
});

describe("risk flags", () => {
  it("flags a high resale estimate but keeps the rank", () => {
    const top = rank(all, "flip")[0];
    expect(top.verdict).toBe("Look closer");
    expect(top.risks[0]).toMatch("unusually high");
  });
  it("ignores the resale estimate when renting", () => expect(riskFlags(byId("P023"), "rent")).toEqual([]));
  it("flags cramped bedrooms", () => expect(riskFlags(byId("P029"), "rent")[0]).toMatch("218 sqft"));
  it("never recommends a listing with missing numbers", () => {
    for (const bad of [null, undefined, NaN, 0, -5]) {
      const r = evaluate({ ...base, list_price: bad }, "flip");
      expect(r.verdict).toBe("Skip");
      expect(r.risks[0]).toMatch("missing");
    }
  });
});

describe("assumptions", () => {
  it("fills in defaults", () => expect(parseAssumptions({}).value).toEqual(DEFAULTS));
  it("rejects values out of range or of the wrong type", () => {
    expect(parseAssumptions({ downPct: 0 }).error).toMatch("Down payment");
    expect(parseAssumptions({ loanRate: "7" }).error).toMatch("Loan rate");
    expect(parseAssumptions([]).error).toBeTruthy();
  });
  it("drops unknown keys", () => expect(parseAssumptions({ hack: 1 }).value).not.toHaveProperty("hack"));
  it("stress lowers profit and rent", () => {
    const s = stressed(base, { repairs: 0.2, resale: 0.1, rent: 0.1 });
    expect([s.repair_estimate, s.arv_estimate, s.rent_estimate_monthly]).toEqual([24000, 153000, 1800]);
  });
});
