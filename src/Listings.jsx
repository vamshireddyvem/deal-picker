import { useMemo, useState } from "react";
import { rank } from "../shared/deals.js";
import { metricName, pct, usd } from "./format.js";
import { Assumptions, MoneyBar, PickButton } from "./parts.jsx";

const GROUPS = [
  ["Look closer", "Passes all three checks"],
  ["Maybe", "Makes money, but misses at least one check"],
  ["Skip", "Loses money on these assumptions, or is missing data"],
];

function Row({ result, place, picks, togglePick }) {
  const { listing: l, strategy, numbers: n, metric, checks, risks } = result;
  const missed = checks.filter((c) => !c.pass);
  return (
    <li className="row">
      <span className="place">{place}</span>
      <div className="what">
        <a href={`#/${strategy}/deal/${l.id}`}>{l.address}</a>
        <p>{l.city}, {l.state} · {l.beds} bd, {l.baths} ba · {usd(l.list_price)}</p>
        {risks.length > 0 && <span className="risk">Higher risk: check the data</span>}
        {l.status === "Pending" && <span className="tag">Pending</span>}
      </div>
      <div className="score">
        <b>{pct(metric)}</b>
        <span>{metricName[strategy]}</span>
      </div>
      <div className="why">
        <MoneyBar result={result} />
        <p>{strategy === "flip" ? `${usd(n.profit)} ${n.profit < 0 ? "loss" : "profit"}` : `${usd(n.monthlyCash)} a month after the loan`}
          {missed.length > 0 && result.verdict === "Maybe" && `. Misses: ${missed.map((c) => c.label.toLowerCase()).join("; ")}`}</p>
      </div>
      <PickButton id={l.id} address={l.address} picks={picks} togglePick={togglePick} />
    </li>
  );
}

export default function Listings({ listings, strategy, assumptions, changeAssumptions, picks, togglePick, filters, setFilters }) {
  const [filtersOpen] = useState(() => matchMedia("(min-width: 761px)").matches);
  const set = (key) => (e) => setFilters({ ...filters, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const cities = useMemo(() => [...new Set(listings.map((l) => l.city))].sort(), [listings]);
  const ranked = useMemo(
    () => rank(listings, strategy, assumptions, { includePending: filters.pending }).map((r, i) => ({ ...r, place: i + 1 })),
    [listings, strategy, assumptions, filters.pending],
  );
  const text = filters.text.trim().toLowerCase();
  const shown = ranked.filter(({ listing: l, risks }) =>
    (!text || `${l.address} ${l.city} ${l.zip} ${l.property_type}`.toLowerCase().includes(text)) &&
    (!filters.city || l.city === filters.city) &&
    (!filters.maxPrice || l.list_price <= Number(filters.maxPrice)) &&
    (!filters.saferOnly || risks.length === 0));
  const good = ranked.filter((r) => r.verdict === "Look closer").length;
  const filtered = text || filters.city || filters.maxPrice || filters.saferOnly;

  return (
    <>
      <section className="intro">
        <h1>{good === 0 ? "No listings pass every check" : `${good} of ${ranked.length} listings ${good === 1 ? "is" : "are"} worth a closer look`}</h1>
        <p>{strategy === "flip"
          ? "Ranked by profit divided by the cash you put in. Each bar splits the resale value into price, repairs, costs, and what you keep."
          : "Ranked by yearly cash left after the loan, divided by the cash you put in. Each bar splits the monthly rent."}</p>
        <ul className="legend">
          <li><i className="price" />{strategy === "flip" ? "Price" : "Loan payment"}</li>
          <li><i className="repairs" />{strategy === "flip" ? "Repairs" : "Running costs"}</li>
          <li><i className="costs" />{strategy === "flip" ? "Buying, holding, selling" : "Empty months"}</li>
          <li><i className="profit" />{strategy === "flip" ? "Profit" : "Cash left"}</li>
          <li><i className="loss" />{strategy === "flip" ? "Loss" : "Shortfall"}</li>
        </ul>
      </section>

      <details className="filter-box" open={filtersOpen}>
      <summary>Filter listings</summary>
      <section className="filters" aria-label="Filters">
        <label>Search<input type="search" value={filters.text} onChange={set("text")} placeholder="Street, ZIP, or type" /></label>
        <label>City<select value={filters.city} onChange={set("city")}><option value="">All cities</option>{cities.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>Max price<select value={filters.maxPrice} onChange={set("maxPrice")}><option value="">Any price</option>{[100, 150, 200, 250, 300].map((k) => <option key={k} value={k * 1000}>{usd(k * 1000)}</option>)}</select></label>
        <label className="check"><input type="checkbox" checked={filters.saferOnly} onChange={set("saferOnly")} />Hide higher risk</label>
        <label className="check"><input type="checkbox" checked={filters.pending} onChange={set("pending")} />Include pending</label>
      </section>
      </details>

      {shown.length === 0 && (
        <section className="empty"><h2>No listings match these filters</h2>
          <button className="button" onClick={() => setFilters({ text: "", city: "", maxPrice: "", saferOnly: false, pending: filters.pending })}>Clear filters</button></section>
      )}
      {GROUPS.map(([verdict, meaning]) => {
        const rows = shown.filter((r) => r.verdict === verdict);
        if (!rows.length) return null;
        return (
          <details key={verdict} className={`group g-${verdict.split(" ")[0].toLowerCase()}`} open={verdict !== "Skip" || !!filtered}>
            <summary><h2>{verdict} <b>{rows.length}</b></h2><span>{meaning}</span></summary>
            <ol>{rows.map((r) => <Row key={r.listing.id} result={r} place={r.place} picks={picks} togglePick={togglePick} />)}</ol>
          </details>
        );
      })}
      <Assumptions strategy={strategy} assumptions={assumptions} changeAssumptions={changeAssumptions} />
    </>
  );
}
