---
"@slotform/query": minor
---

`QueryProvider`'s `status` answers a read, `(submission) => Selection<Outcome | undefined>`, asked afresh each time. A web app's `src/app/submission-status.ts` (a default `SubmissionStatus`) is handed to the generated provider, so an act whose outcome is unknown offers Check there.
