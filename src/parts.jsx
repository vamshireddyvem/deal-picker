import { useEffect, useState } from "react";
import { ASSUMPTIONS, DEFAULTS } from "../shared/deals.js";
import { usd } from "./format.js";

/** Shows where every dollar goes: resale value or monthly rent, split into costs and what's left. */
export function MoneyBar({ result, legend = false }) {
  const { listing: l, strategy, numbers: n } = result;
  if (!Number.isFinite(result.metric)) return null;
  const flip = strategy === "flip";
  const left = flip ? n.profit : n.monthlyCash;
  const parts = flip
    ? [["price", "Price", l.list_price], ["repairs", "Repairs", l.repair_estimate], ["costs", "Buying, holding, selling", n.closing + n.holding + n.selling]]
    : [["price", "Loan payment", n.payment], ["repairs", "Running costs", n.operating], ["costs", "Empty months", n.vacancy]];
  parts.push(left >= 0 ? ["profit", flip ? "Profit" : "Cash left", left] : ["loss", flip ? "Loss" : "Shortfall", -left]);
  const total = parts.reduce((sum, p) => sum + p[2], 0);
  const whole = flip ? `${usd(l.arv_estimate)} resale` : `${usd(n.gross)} monthly rent`;
  return (
    <div className="money">
      <div className="bar" role="img" aria-label={`${whole}: ${parts.map((p) => `${p[1]} ${usd(p[2])}`).join(", ")}`}>
        {parts.map(([kind, , value]) => <span key={kind} className={kind} style={{ width: `${(value / total) * 100}%` }} />)}
      </div>
      {legend && (
        <ul className="legend">
          {parts.map(([kind, label, value]) => <li key={kind}><i className={kind} />{label} <b>{usd(value)}</b></li>)}
        </ul>
      )}
    </div>
  );
}

export function PickButton({ id, picks, togglePick, address }) {
  const saved = picks.some((p) => p.listing_id === id);
  return (
    <button className={saved ? "pick saved" : "pick"} aria-pressed={saved} aria-label={`${saved ? "Remove" : "Pick"} ${address}`} onClick={() => togglePick(id)}>
      {saved ? "Picked" : "Pick"}
    </button>
  );
}

export const Verdict = ({ value }) => <span className={`verdict v-${value.split(" ")[0].toLowerCase()}`}>{value}</span>;

function Field({ name, value, onCommit }) {
  const a = ASSUMPTIONS[name];
  const scale = a.pct ? 100 : 1;
  const show = (v) => String(+(v * scale).toFixed(3));
  const [draft, setDraft] = useState(show(value));
  const [error, setError] = useState("");
  useEffect(() => { setDraft(show(value)); setError(""); }, [value]);

  function commit() {
    const next = Number(draft) / scale;
    if (draft.trim() === "" || !Number.isFinite(next) || next < a.min || next > a.max) {
      setError(`Enter ${show(a.min)} to ${show(a.max)}`);
    } else {
      setError("");
      if (Math.abs(next - value) > 1e-9) onCommit(name, next);
    }
  }
  return (
    <label className="field">
      <span>{a.label}</span>
      <span className="input">
        <input inputMode="decimal" value={draft} aria-invalid={!!error} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()} />
        {a.pct && "%"}
      </span>
      <small className={error ? "error" : ""}>{error || a.help}</small>
    </label>
  );
}

export function Assumptions({ strategy, assumptions, changeAssumptions }) {
  const names = Object.keys(ASSUMPTIONS).filter((k) => ["both", strategy].includes(ASSUMPTIONS[k].group));
  const changed = Object.keys(DEFAULTS).some((k) => DEFAULTS[k] !== assumptions[k]);
  return (
    <details className="assumptions">
      <summary>Assumptions{changed && <em>Edited</em>}</summary>
      <div className="fields">
        {names.map((k) => <Field key={k} name={k} value={assumptions[k]} onCommit={(name, v) => changeAssumptions({ ...assumptions, [name]: v })} />)}
      </div>
      <p>Changes apply to every listing and are saved in this browser.{" "}
        {changed && <button className="link" onClick={() => changeAssumptions(DEFAULTS)}>Reset to defaults</button>}
      </p>
    </details>
  );
}
