# My Digital Planner notes

## OpenAI models available from the project key

The models list returned one name containing “luna”:

- `gpt-5.6-luna`

## Version 1

- Selected model: `gpt-5.6-luna`.
- Saves on this computer only for now (browser localStorage; no real student data).
- Start the project with: `python3 server.py`
- Done: saved the project brief in `BRIEF.md`; Version 1 includes adding assignments, recording available study times, marking a task missed, and asking the AI for a short rescheduled plan.
- Done: the local AI server reads the key from `.env`, sends `BRIEF.md` as the AI instructions, and keeps the key off the page.
- Done: tested the main flow with made-up assignments; a missed math task was rescheduled and a history task was planned.
- Done: added a simple upcoming schedule that shows the next study time, task, and due date.
- Done: added editable planner date and time controls that are sent to the AI.
- Done: made each assignment's estimated minutes editable and told the AI to follow that estimate.
- Done: added a Completed checkbox that removes finished assignments from the planner.
- Done: added Edit and Delete controls for saved assignments, with confirmation before deletion.
- Done: sorted the assignment list by due date, with missing dates kept at the bottom.
- Done: added a quick prompt for breaking a big project into smaller numbered steps.
- Done: made the big-project helper clearly visible above the AI question.
- Verified: the AI broke a made-up science project into a short numbered plan.
- Verified: typed a made-up assignment, added available study time, and received an AI plan.
- Preview: `http://127.0.0.1:8000`
- After each save point, push it to GitHub.
- The AI connects through `getKey()`.

## Online with Vercel

- Vercel serves the project page files and runs `api/plan.js` as the server-side AI function.
- `api/plan.js` calls `getKey()` on the server; the browser receives only the AI answer.
- Set `KEYGEN_URL` and `KEYGEN_TOKEN` in Vercel Project Settings → Environment Variables.
- No build command or output-folder setting is needed. `vercel.json` allows up to 60 seconds for the AI function.
- Keep the local `.env` file ignored; never upload it or put either value in the code.

## Maybe Later

- Import assignments from Google Classroom or another school system.
- Add parent/teacher sharing only with clear permission.
- Add sign-in and a real database after privacy and school approval.
- Add calendar export, notifications, and a mobile-friendly installable version.
