---
"@slotform/db": minor
---

A remote D1 apply holds a lock row in the deployed database, so a second operator or checkout is refused; it reads the database's own migration history before and after, refuses a history this checkout does not extend, reports what ran (and what ran before a failure) and resumes on a rerun. The deploy review lists the migrations pending against that history. `db create` reads the database id from `wrangler d1 list --json` and finds an existing database by name before creating one.
