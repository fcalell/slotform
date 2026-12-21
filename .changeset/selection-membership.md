---
"@slotform/api": minor
"@slotform/ui-core": minor
"@slotform/query": minor
"@slotform/react-ui": minor
"@slotform/screens": patch
---

A query selection is bound to the membership it was reviewed against. A window answer carries `membership`, a digest of every id its filter matches (`membership(ids)` from `@slotform/api/lib/membership`), and a page answered with another restarts the read, so a row swapped at the same total is seen. A `Picked` over the query, and `Selector`, carry it; the `Table` hands a held pick back with the read's current membership, so a confirmation bound to it is withdrawn, and over a `pages` read the head tick picks the rows loaded. `chosenWhere` is gone: `chosen(selection, source)` resolves a selection to the members the caller may act on now (`sqlMembers` over a table), refusing a query selection whose rows changed with "The selection changed since it was reviewed. Review it again."; `eachMember` acts on each member and returns a `MemberReport` (`memberReport`) of applied, untouched and unknown members. The showcase's deploys act on an in-memory store: Delete all previews is bound to the previews' membership and reports each preview.
