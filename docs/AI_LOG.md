# AI Log

## Tools I used

- **Claude (Claude Opus 5.6, in the Claude in Chrome side panel):** reading the challenge, planning, writing the code and tests, drafting the README, both logs, and the video script, shortening the pauses in the video, and testing the app in a browser. It was the only AI tool I used.

## Three prompts that mattered

1. **"Okay, let's go with the investor."** Claude turned the Track 1 brief into formulas and ranking rules, then ran them on the 30 listings before any screens existed.
2. **"Let's go with option one since Maya needs to know or differentiate between the risk and the safer options."** This became the "Higher risk" label, the risk explanations, and the "Hide higher risk" filter.
3. **"I want you to work with PostgreSQL, JavaScript as the backend, with Node.js and React in the frontend."** Claude had started in TypeScript, so it converted the deal math and built the rest on this stack.

## Where the AI was wrong

- **Wrong number:** Claude first said listing P010 cost $275,000. That was its resale value. The price is $256,000. The mistake showed up when the formulas ran on the real data. The conclusion held (it loses money), but the explanation was wrong.
- **Misplaced warning:** The first version showed the "high resale estimate" warning on rentals too, where resale value doesn't affect the return. It now shows only for resale, and a test covers it.
- **Phone layout:** The first version pushed the best deal below the filters. Screenshots at phone size showed it.

## How I verified the work

Claude wrote and ran these checks:

- Automated tests compare the formulas to hand-worked examples, including a standard loan payment.
- API tests run against a real PostgreSQL database.
- A scripted browser run picked deals, saved a note, restarted the server, and confirmed that both were still there.
- The same checks passed on the live app, including saved picks after a redeploy.

## What I did without AI

I chose the track and the tech stack, and I decided that risky deals should stay in the ranking with a label. I also set up the GitHub and Vercel access and added the database connection myself. Claude wrote the code and proposed the ranking method, the default assumptions, and the hosting.

I wouldn't trust AI to state a number without running it against the real data. The P010 mistake sounded completely reasonable until the formulas ran.

## Full history

[Full Claude chat for this project](https://claude.ai/share/f98937cb-ab15-40ba-b3f1-96668827194d)

For a short version, see [prompts, tasks, and commands](PROMPTS.md).
