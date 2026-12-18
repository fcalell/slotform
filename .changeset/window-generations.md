---
"@slotform/query": minor
"@slotform/ui-core": minor
"@slotform/api": patch
---

A window read keeps the pages a collection showed from its start apart from the pages a scroller evicts, ties each page to the answer it was asked of, and restarts when a page disagrees with the pages loaded; `paginateWindow` counts distinct ids and reads rows only among the ids the filter still matches.
