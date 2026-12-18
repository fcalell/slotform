---
"@slotform/ui-core": minor
"@slotform/react-ui": minor
---

A bulk act that completed in part says which members it left: a chosen bar takes `report`, which reads `{ applied, untouched, unknown }` (a `MemberReport`, by the names the line reads) from what its act resolved with. Where any member was left untouched or is unknown, the bar's line names the members done, untouched and unknown, with no Retry, in place of the act's `done`, `to` and `close`. An `Attemptable` takes `report`, a sentence read from its resolved value, drawn as its line; `reportSentence` and the `chosenApplied`, `chosenUntouched` and `chosenUnknown` words compose the chosen bar's.
