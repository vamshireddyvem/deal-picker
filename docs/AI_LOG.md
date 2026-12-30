# AI Log

## Tools I used

- **Claude (Claude Opus 5.6, in the Claude in Chrome side panel):** reading the challenge, planning, writing the code, tests, and docs, and testing the app in a browser.
- > TODO (Vamshi): add any other AI tool you use.

## Three prompts that mattered

1. **"Okay, let's go with the investor."** Claude turned the Track 1 brief into formulas and ranking rules, then ran them on the 30 listings before any screens existed.
2. **"Let's go with option one since Maya needs to know or differentiate between the risk and the safer options."** This became the "Higher risk" label, the risk explanations, and the "Hide higher risk" filter.
3. **"I want you to work with PostgreSQL, JavaScript as the backend, with Node.js and React in the frontend."** Claude had started in TypeScript, so it converted the deal math and built the rest on this stack.

## Where the AI was wrong

- **Wrong number:** Claude first said listing P010 cost $275,000. That was its resale value. The price is $256,000. The mistake showed up when the formulas ran on the real data. The conclusion held (it loses money), but the explanation was wrong.
- **Misplaced warning:** The first version showed the "high resale estimate" warning on rentals too, where resale value doesn't affect the return. It now shows only for resale, and a test covers it.
- **Phone layout:** The first version pushed the best deal below the filters. Screenshots at phone size showed it.

## How I verified the work

- Automated tests compare the formulas to hand-worked examples, including a standard loan payment.
- API tests run against a real PostgreSQL database.
- A scripted browser run picked deals, saved a note, restarted the server, and confirmed that both were still there.
- > TODO (Vamshi): work one deal by hand and note which one. Read `shared/deals.js` line by line.

## What I did without AI

> TODO (Vamshi): be honest here. So far: choosing the track, the risk-label decision, and the tech stack.

## Full history

> TODO (Vamshi): add the share link or transcript.
