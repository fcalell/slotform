---
"@slotform/node": patch
---

A built server loads the app's worker and services after it has checked its port and environment, as the source form does, so a bad `PORT` leaves the app's code unread. The generated entry passes `modules` as loaders.
