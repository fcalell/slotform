---
"@slotform/query": patch
---

A refreshed read no longer releases writes waiting on a submission whose outcome is unknown. The submission record must prove the outcome, including the revision for a successful versioned write. Unrelated writes continue.
