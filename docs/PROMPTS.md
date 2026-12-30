# Prompts, Tasks, and Commands

How I built Deal Picker with Claude on December 30, 2026. Times are Central.

**About this page:** The "What I typed" lines are my real prompts, with a few shortened (marked with ...). Claude wrote the "Cleaned-up prompt" lines afterward, so the steps are easy to follow and reuse. They aren't what I typed. This page is a summary. The full history is linked in [the AI log](AI_LOG.md).

## 1. Understand the challenge (12:26 PM)

- **What I typed:** "First, I want to go through the challenge and work on opening the Github page, see the challenges up there, and let's go from there."
- **Cleaned-up prompt:** Open the challenge repo. Read the README, all three tracks, and the sample data. Compare the tracks and recommend one.
- **Task done:** Claude compared the three tracks and recommended Track 1.

## 2. Pick the track and build the math first (12:28 PM)

- **What I typed:** "Okay, let's go with the investor."
- **Cleaned-up prompt:** Build Track 1. Before any screens, write the return formulas for fix-and-resell and buy-and-rent as tested code. Run them on the 30 listings and show me the ranking.
- **Task done:** Formulas, ranking rules, and 8 tests. Running them on the data also exposed a wrong price Claude had given me earlier.

## 3. Decide how to handle risky deals (12:32 PM)

- **What I typed:** "Let's go with option one since Maya needs to know or differentiate between the risk and the safer options."
- **Cleaned-up prompt:** Keep suspicious deals in the ranking, but label them Higher risk and explain why. Let Maya hide them.
- **Task done:** Risk labels, explanations, and a "Hide higher risk" filter.

## 4. Choose the stack and build the app (12:32 PM)

- **What I typed:** "And I want you to work with PostgreSQL, JavaScript as the backend, with Node.js and React in the frontend."
- **Cleaned-up prompt:** Use React for the frontend, Node.js with JavaScript for the backend, and PostgreSQL for storage. Build ranked listings, a deal page that shows its math, and saved picks with notes. Make it work on a phone and test it in a real browser.
- **Task done:** The full app, 28 passing tests, and a browser test that restarted the server to prove picks were saved. Phone screenshots led to a layout fix.

## 5. Put it online (12:49 to 12:56 PM)

- **What I typed:** "Now you have my GitHub access. Could you check it again?" ... "yes" ... "I have signed in to Vercel. Could you check? And continue."
- **Cleaned-up prompt:** Create a public GitHub repo and push the code. Create a Neon database and load the listings. Set up the Vercel import, then test the live app.
- **Task done:** Claude created the repo and database and pushed the code. I connected the accounts, added the database connection string, and deployed. Claude then tested the live app and confirmed that picks survive a redeploy.

## 6. Prepare the submission (1:01 to 2:01 PM)

- **What I typed:** "First, let's get ready with all the documents that are necessary for the submission." ... "Can you answer those questions in a human response by yourself?" ... "Just navigate me according to the video script."
- **Cleaned-up prompt:** Finish the decision log and AI log. Write a 4-minute video script that matches the app, and walk me through each click.
- **Task done:** Claude drafted both logs and the video script. I recorded the video, and Claude shortened the pauses to bring it under 5 minutes.

## Main commands

```bash
# Set up and run locally
npm install
npm run db:setup        # creates tables and loads the 30 listings
npm run dev

# Check the work
npm test                # formulas, ranking, risk flags, input limits
TEST_DATABASE_URL=<your database URL> npm test   # adds the API tests
npm run build

# Publish: Vercel redeploys after each push
git add .
git commit -m "Describe the change"
git push
```
