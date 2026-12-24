---
"@slotform/cli": minor
"@slotform/db": minor
"@slotform/expo": minor
---

Breaking: a declined command fails. Answering no to `slotform deploy`, `add`, `remove`, `db push`, `db generate`, `db reset`, `db seed` or an Expo command prints "Declined: nothing was done." and exits 1, where some exited 0. For plugin authors, `approvePlan` returns nothing and ends the command itself on a no: drop the check of its result.
