import { useState } from "react";
import { evaluate } from "../shared/deals.js";
import { pct, usd } from "./format.js";
import { Verdict } from "./parts.jsx";

function Note({ pick, address, saveNote }) {
  const [draft, setDraft] = useState(pick.note);
  const [state, setState] = useState("");
  async function save() {
    if (draft === pick.note) return;
    setState("Saving…");
    try {
      await saveNote(pick.listing_id, draft);
      setState("Saved");
    } catch (e) {
      setState(`Not saved. ${e.message}`);
    }
  }
  return (
    <>
      <textarea aria-label={`Note for ${address}`} rows="3" maxLength="500" placeholder="Next step or question" value={draft} onChange={(e) => { setDraft(e.target.value); setState(""); }} onBlur={save} />
      <small role="status">{state}</small>
    </>
  );
}

export default function Picks({ listings, picks, strategy, assumptions, togglePick, saveNote }) {
  const chosen = picks
    .map((pick) => ({ pick, l: listings.find((x) => x.id === pick.listing_id) }))
    .filter((x) => x.l)
    .map((x) => ({ ...x, flip: evaluate(x.l, "flip", assumptions), rent: evaluate(x.l, "rent", assumptions) }));

  if (!chosen.length) {
    return <section className="empty"><h1>You haven't picked any deals yet</h1><p>Pick up to 3 from the list, and you can compare them here side by side.</p><a className="button" href={`#/${strategy}`}>See the ranked listings</a></section>;
  }
  const rows = [
    ["Price", (x) => usd(x.l.list_price)],
    ["Repairs", (x) => usd(x.l.repair_estimate)],
    ["Size", (x) => `${x.l.beds} bd, ${x.l.baths} ba, ${x.l.sqft?.toLocaleString("en-US")} sqft`],
    ["Days listed", (x) => x.l.days_listed],
    ["Fix and resell", (x) => <Verdict value={x.flip.verdict} />, true],
    ["Profit", (x) => usd(x.flip.numbers.profit)],
    ["Return on cash", (x) => pct(x.flip.metric)],
    ["Break-even resale", (x) => usd(x.flip.numbers.breakEvenResale)],
    ["Buy and rent", (x) => <Verdict value={x.rent.verdict} />, true],
    ["Cash left each month", (x) => usd(x.rent.numbers.monthlyCash)],
    ["Cash-on-cash", (x) => pct(x.rent.metric)],
    ["Cap rate", (x) => pct(x.rent.numbers.capRate)],
    ["Risks", (x) => {
      const all = [...new Set([...x.flip.risks, ...x.rent.risks])];
      return all.length ? all.map((r) => <p key={r}>{r}</p>) : "None flagged";
    }, true],
    ["Your note", (x) => <Note pick={x.pick} address={x.l.address} saveNote={saveNote} />],
    ["", (x) => <button className="link" onClick={() => togglePick(x.l.id)} aria-label={`Remove ${x.l.address}`}>Remove</button>],
  ];
  const n = chosen.length;
  return (
    <>
      <section className="intro">
        <h1>{n < 3 ? `${n} of 3 picked` : n === 3 ? "Your 3 picks" : `${n} picks: narrow it to 3`}</h1>
        <p>Compare them side by side. Picks and notes are saved in this browser.</p>
      </section>
      <div className="compare" tabIndex="0" role="region" aria-label="Comparison of your picks">
        <table>
          <thead><tr><td />{chosen.map((x) => <th key={x.l.id} scope="col"><a href={`#/${strategy}/deal/${x.l.id}`}>{x.l.address}</a><span>{x.l.city}, {x.l.state}</span></th>)}</tr></thead>
          <tbody>{rows.map(([label, cell, start]) => <tr key={label} className={start ? "start" : ""}><th scope="row">{label}</th>{chosen.map((x) => <td key={x.l.id}>{cell(x)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
