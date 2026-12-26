---
"@slotform/api": minor
---

Breaking: A policy's `discover` is asked once for all the operations a caller may see: it takes `operations` and answers the names of those the caller may know, as a `ReadonlySet<string>`, where it took one `operation` and answered a boolean. Listing operations asks the application's store one question and not one for each. A failure in it fails the listing, where it left the operation out.
