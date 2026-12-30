import { useCallback, useEffect, useState } from "react";
import { DEFAULTS } from "../shared/deals.js";
import { api } from "./api.js";
import { strategyName } from "./format.js";
import Deal from "./Deal.jsx";
import Listings from "./Listings.jsx";
import Picks from "./Picks.jsx";

// Links look like #/flip, #/rent/deal/P004, and #/flip/picks, so any screen can be shared or bookmarked.
function readRoute() {
  const [strategy, page, id] = location.hash.replace(/^#\/?/, "").split("/");
  return { strategy: strategy === "rent" ? "rent" : "flip", page: page || "list", id };
}

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [listings, setListings] = useState(null);
  const [picks, setPicks] = useState([]);
  const [assumptions, setAssumptions] = useState(DEFAULTS);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [filters, setFilters] = useState({ text: "", city: "", maxPrice: "", saferOnly: false, pending: false });

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const [rows, me] = await Promise.all([api.listings(), api.me()]);
      setPicks(me.picks);
      setAssumptions(me.assumptions);
      setListings(rows);
    } catch (e) {
      setLoadError(e.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const onHash = () => {
      const next = readRoute();
      setRoute((prev) => {
        if (prev.page !== next.page || prev.id !== next.id) window.scrollTo(0, 0);
        return next;
      });
    };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);

  // Update the screen first, then undo it if the server says no.
  async function togglePick(id) {
    const before = picks;
    const saved = before.some((p) => p.listing_id === id);
    setNotice("");
    setPicks(saved ? before.filter((p) => p.listing_id !== id) : [...before, { listing_id: id, note: "" }]);
    try {
      await (saved ? api.removePick(id) : api.savePick(id, ""));
    } catch (e) {
      setPicks(before);
      setNotice(`Your pick wasn't saved. ${e.message}`);
    }
  }

  async function saveNote(id, note) {
    await api.savePick(id, note);
    setPicks((all) => all.map((p) => (p.listing_id === id ? { ...p, note } : p)));
  }

  async function changeAssumptions(next) {
    const before = assumptions;
    setNotice("");
    setAssumptions(next);
    try {
      await api.saveAssumptions(next);
    } catch (e) {
      setAssumptions(before);
      setNotice(`Your assumptions weren't saved. ${e.message}`);
    }
  }

  const { strategy, page, id } = route;
  const rest = page === "deal" ? `/deal/${id}` : page === "picks" ? "/picks" : "";
  const shared = { listings, picks, assumptions, strategy, togglePick, changeAssumptions };

  return (
    <>
      <header className="top">
        <a className="brand" href={`#/${strategy}`}>Deal Picker</a>
        <nav className="switch" aria-label="Strategy">
          {["flip", "rent"].map((s) => (
            <a key={s} href={`#/${s}${rest}`} aria-current={s === strategy ? "true" : undefined}>{strategyName[s]}</a>
          ))}
        </nav>
        <a className="picks-link" href={`#/${strategy}/picks`} aria-current={page === "picks" ? "page" : undefined}>
          Picks <b>{picks.length}</b>
        </a>
      </header>
      {notice && <p className="notice" role="alert">{notice} <button className="link" onClick={() => setNotice("")}>Dismiss</button></p>}
      <main>
        {loadError ? (
          <section className="empty"><h1>The listings didn't load</h1><p>{loadError}</p><button className="button" onClick={load}>Try again</button></section>
        ) : !listings ? (
          <p className="empty" role="status">Loading listings…</p>
        ) : page === "deal" ? (
          <Deal key={id} id={id} {...shared} />
        ) : page === "picks" ? (
          <Picks saveNote={saveNote} {...shared} />
        ) : (
          <Listings filters={filters} setFilters={setFilters} {...shared} />
        )}
      </main>
      <footer>Sample data for a build challenge. Resale, repair, and rent figures are estimates, not appraisals or financial advice.</footer>
    </>
  );
}
