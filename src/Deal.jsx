import { useState } from "react";
import { evaluate, stressed } from "../shared/deals.js";
import { metricName, pct, short, usd } from "./format.js";
import { Assumptions, MoneyBar, PickButton, Verdict } from "./parts.jsx";

function summary({ strategy, numbers: n, verdict, metric, checks }) {
  if (!Number.isFinite(metric)) return "There isn't enough data to score this deal.";
  const result = strategy === "flip"
    ? `You'd put in ${usd(n.cashIn)} and ${n.profit < 0 ? "lose" : "make"} about ${usd(Math.abs(n.profit))}.`
    : `You'd put in ${usd(n.cashIn)} and ${n.monthlyCash < 0 ? "lose" : "keep"} about ${usd(Math.abs(n.monthlyCash))} a month.`;
  const passed = checks.filter((c) => c.pass).length;
  return `${result} ${verdict === "Look closer" ? "It passes all three checks." : `It passes ${passed} of 3 checks.`}`;
}

/** Every number on the page, with the arithmetic that produced it. */
function steps({ strategy, listing: l, numbers: n }, a) {
  return strategy === "flip" ? [
    ["Buying costs", `${usd(l.list_price)} × ${short(a.buyClosingPct)}`, usd(n.closing)],
    ["Holding costs", `${usd(l.list_price)} × ${short(a.holdMonthlyPct)} × ${a.holdMonths} months`, usd(n.holding)],
    ["Selling costs", `${usd(l.arv_estimate)} × ${short(a.sellCostPct)}`, usd(n.selling)],
    ["Cash you put in", "price + repairs + buying + holding", usd(n.cashIn)],
    ["Profit", "resale − selling − cash in", usd(n.profit)],
    ["Return on cash", "profit ÷ cash in", pct(n.roi)],
    ["Max offer", `${usd(l.arv_estimate)} × ${short(a.maxOfferPct)} − repairs`, usd(n.maxOffer)],
    ["Break-even resale", "cash in ÷ (1 − selling costs)", usd(n.breakEvenResale)],
  ] : [
    ["Empty months", `${usd(n.gross)} × ${short(a.vacancyPct)}`, `${usd(n.vacancy)}/mo`],
    ["Running costs", `rent collected × ${short(a.operatingPct)}`, `${usd(n.operating)}/mo`],
    ["Yearly income before loan", "(rent − empty months − running costs) × 12", usd(n.noi)],
    ["Loan payment", `${usd(n.loan)} at ${short(a.loanRate)} for ${a.loanYears} years`, `${usd(n.payment)}/mo`],
    ["Cash left each month", "yearly income ÷ 12 − loan payment", usd(n.monthlyCash)],
    ["Cash you put in", "down payment + repairs + buying costs", usd(n.cashIn)],
    ["Cash-on-cash return", "cash left × 12 ÷ cash in", pct(n.cashOnCash)],
    ["Cap rate", "yearly income ÷ (price + repairs + buying costs)", pct(n.capRate)],
  ];
}

export default function Deal({ id, listings, strategy, assumptions, changeAssumptions, picks, togglePick }) {
  const [what, setWhat] = useState({ repairs: 0, income: 0 });
  const l = listings.find((x) => x.id === id);
  if (!l) return <section className="empty"><h1>We can't find that listing</h1><a className="button" href={`#/${strategy}`}>See all listings</a></section>;

  const r = evaluate(l, strategy, assumptions);
  const flip = strategy === "flip";
  const drop = what.income / 100;
  const test = evaluate(stressed(l, { repairs: what.repairs / 100, resale: drop, rent: drop }), strategy, assumptions);
  const other = evaluate(l, flip ? "rent" : "flip", assumptions);
  const scored = Number.isFinite(r.metric);

  return (
    <article className="deal">
      <a className="back" href={`#/${strategy}`}>All listings</a>
      <header className="deal-head">
        <div>
          <h1>{l.address}</h1>
          <p>{l.city}, {l.state} {l.zip} · {l.property_type} · {l.beds} bd, {l.baths} ba · {l.sqft?.toLocaleString("en-US")} sqft · built {l.year_built}</p>
          <p>{l.status}, listed {l.days_listed} days · source: {l.source}</p>
        </div>
        <PickButton id={l.id} address={l.address} picks={picks} togglePick={togglePick} />
      </header>

      <section className="answer">
        <Verdict value={r.verdict} />
        <p className="lead">{summary(r)}</p>
        <p className="big"><b>{pct(r.metric)}</b> {metricName[strategy]}</p>
        <MoneyBar result={r} legend />
      </section>

      {r.risks.length > 0 && (
        <section className="risks"><h2>Higher risk: check before you act</h2><ul>{r.risks.map((x) => <li key={x}>{x}</li>)}</ul></section>
      )}

      <section>
        <h2>The three checks</h2>
        <ul className="checks">
          {r.checks.map((c) => <li key={c.label} className={c.pass ? "pass" : "fail"}><span>{c.pass ? "Pass" : "Miss"}</span><div><b>{c.label}</b><p>{c.detail}</p></div></li>)}
        </ul>
      </section>

      {scored && (
        <section>
          <h2>What if the estimates are wrong?</h2>
          <div className="sliders">
            <label>Repairs cost {what.repairs}% more<input type="range" min="0" max="100" step="5" value={what.repairs} onChange={(e) => setWhat({ ...what, repairs: +e.target.value })} /></label>
            <label>{flip ? "Resells" : "Rents"} for {what.income}% less<input type="range" min="0" max="50" step="1" value={what.income} onChange={(e) => setWhat({ ...what, income: +e.target.value })} /></label>
          </div>
          <p className="whatif" aria-live="polite"><Verdict value={test.verdict} />{" "}
            <b>{flip ? usd(test.numbers.profit) : `${usd(test.numbers.monthlyCash)} a month`}</b> and a {pct(test.metric)} {metricName[strategy]}</p>
        </section>
      )}

      {scored && (
        <section>
          <h2>How we got these numbers</h2>
          <p className="muted">Starting estimates: {flip ? `resale ${usd(l.arv_estimate)}` : `rent ${usd(l.rent_estimate_monthly)} a month`}, repairs {usd(l.repair_estimate)}, price {usd(l.list_price)}.</p>
          <dl className="steps">{steps(r, assumptions).map(([name, how, value]) => <div key={name}><dt>{name}<small>{how}</small></dt><dd>{value}</dd></div>)}</dl>
        </section>
      )}
      <Assumptions strategy={strategy} assumptions={assumptions} changeAssumptions={changeAssumptions} />
      <p className="other">As a {flip ? "rental" : "resale"}: <Verdict value={other.verdict} /> {pct(other.metric)} {metricName[other.strategy]}. <a href={`#/${other.strategy}/deal/${id}`}>See that version</a></p>
    </article>
  );
}
