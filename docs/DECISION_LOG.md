# Decision Log

## The user and the problem, in my own words

Maya buys houses, some to fix and resell and some to rent out. About 40 listings land in her inbox every week, and she looks at them between meetings, often on her phone. She doesn't need more data. She needs to know where to look first and whether she can believe the numbers.

A good 10 minutes means she opens the app, sees the strongest deals at the top, checks why they're there, and leaves with 3 picks she could explain to a partner.

## Five decisions I made

1. **Decision (product):** Keep suspicious deals in the ranking with a visible "Higher risk" label.
   **Options:** Label them, or drop them to "Maybe" until someone confirms the estimate.
   **Why:** Maya needs to tell risky options from safer ones. Hiding them could bury the best deals. She can also filter them out.
2. **Decision (product):** Rank by one real return, grouped by three pass/fail checks.
   **Options:** A blended 0-100 score, or a plain sortable table.
   **Why:** A blended score can't be explained. "It returns 36% and passes all three checks" can.
3. **Decision (product):** Treat fix-and-resell and buy-and-rent as separate rankings.
   **Options:** One combined list, or two strategies.
   **Why:** They reward different things. On the sample data, the two rankings come out in a different order.
4. **Decision (technical):** Put the deal math in one JavaScript file used by both Node.js and React.
   **Options:** Calculate on the server, in the browser, or in both places separately.
   **Why:** The numbers update instantly, the server can check inputs with the same limits, and there's only one version to test.
5. **Decision (hosting):** Vercel for the app and Neon for PostgreSQL.
   **Options:** Vercel with Neon, or one always-on server that runs both the app and the database.
   **Why:** Both have free tiers, and Vercel can deploy from GitHub.

## Assumptions

- Maya buys resale projects with cash and rentals with a 25% down payment. If she borrows for resales, profit drops by the interest.
- Resale, repair, and rent figures are estimates, so the app shows the break-even price and a "what if" test.
- The default costs are rough estimates. Maya can change them, and every listing updates.

## What I cut

- **Logins.** An anonymous cookie is enough for one user, and reviewers can start right away. The cost is that picks don't follow Maya to another device.
- **Alerts, importing, and an admin screen.** None of them help her choose 3 deals today.
- **AI-written deal summaries.** The arithmetic already explains each deal, and a summary would be one more thing to verify.

## What broke

- The first deal sat below the filters on a phone. Filters now start closed on small screens, and assumptions moved below the list.
- The first push to GitHub was refused because the Claude GitHub App didn't cover the new repo. Installing it for this repo fixed it.
- The first Vercel deploy worked. I checked it by loading the listings, saving a pick and a note, reloading, finding the row in Neon, and sending bad input.

## Hosting and cost

The app runs on Vercel's free Hobby plan with a Neon PostgreSQL database, so it costs $0 a month at this scale. If 1,000 people used it tomorrow, database connections or the free-tier limits would likely be the first problem. Using Neon's pooled connection string helps with the first.

## If I had one more week

1. Import new listings, because Maya gets about 40 every week.
2. Let her correct one property's resale or rent estimate, because those numbers drive the ranking.
3. Add a sign-in so picks follow her between phone and laptop.
