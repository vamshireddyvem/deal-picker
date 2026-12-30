# Deal Picker

Helps Maya, a real estate investor, pick the 3 listings worth a closer look in under 10 minutes, and see why.

**Live URL:** https://deal-picker.vercel.app
**Track:** 1. Investor Marketplace
**Video walkthrough:** https://drive.google.com/file/d/1mmMpJn-G5lpFejunDQUpwmnEyyHY8UvA/view?usp=sharing

## The problem

Maya gets about 40 listings a week and has 10 minutes to choose 3. Her spreadsheet buries the numbers that matter, and a good deal to resell isn't always a good deal to rent.

## What I built

1. Open the app. Listings are ranked, and the best ones are at the top.
2. Switch between **Fix and resell** and **Buy and rent**. The ranking changes.
3. Open a listing to see the verdict, three checks, risks, a "what if" test, and the arithmetic behind every number.
4. Press **Pick** on up to 3 deals, then open **Picks** to compare them and add notes.

## How ranking works

| | Fix and resell | Buy and rent |
|---|---|---|
| Ranked by | Profit ÷ cash in | Yearly cash after the loan ÷ cash in |
| Check 1 | Price is at or under the max offer (70% of resale value, minus repairs) | Cash-on-cash return is at least 8% |
| Check 2 | Profit is at least $25,000 | At least $200 a month is left |
| Check 3 | Still profitable if repairs run 20% over and it resells for 10% less | Still cash-positive if rent is 10% lower |

- **Look closer** passes all three. **Maybe** makes money but misses at least one. **Skip** loses money or is missing data.
- Suspicious data gets a **Higher risk** label. It doesn't change the rank.
- Pending listings are left out unless you include them.

**Default assumptions (editable in the app):** 2% buying costs, 8% selling costs, 6 months owned at 0.5% of price a month, 5% empty months, 40% running costs, 25% down, 7% loan over 30 years. Resale assumes an all-cash purchase. These are rough estimates, not market data.

## Key decisions

See [the decision log](docs/DECISION_LOG.md). The top three:

1. Rank by one real return, not a blended score.
2. Label risky data instead of hiding or down-ranking it.
3. Keep the math in one file shared by the server and the browser.

## Architecture

- **Frontend:** React, built with Vite (`src/`)
- **Backend:** Node.js and Express, in JavaScript (`server/`; `api/` is the Vercel entry point)
- **Database:** PostgreSQL (`server/schema.sql`)
- **Shared deal math:** `shared/deals.js`
- **Hosting:** Vercel for the app and Neon for PostgreSQL

There's no login. An anonymous cookie links each browser to its own picks, notes, and assumptions.

## Running locally

You need Node.js 22 or newer and a PostgreSQL database.

```bash
npm install
cp .env.example .env      # then set DATABASE_URL
npm run db:setup          # creates tables and loads 30 sample listings
npm run dev               # open http://localhost:5173
```

Environment variables: `DATABASE_URL` (required), `PORT` (optional, defaults to 3001).

## Tests

```bash
npm test
```

This covers the return formulas (checked against hand-worked examples), ranking rules, risk flags, and input limits. To include the API tests, set `TEST_DATABASE_URL` to a database that `npm run db:setup` has loaded.

## AI usage

See [the AI log](docs/AI_LOG.md), which links to the full AI history.

## Known limitations

- Picks stay with one browser, so they don't move from phone to laptop.
- Running costs are one percentage of rent, not real local taxes and insurance.
- There's no screen for adding or importing listings.
- Thresholds like the $25,000 minimum profit are fixed in code.
