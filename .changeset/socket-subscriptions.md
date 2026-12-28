---
"@slotform/node": patch
---

Multiple local subscribers to a channel share one join and leave only when the last subscriber leaves. Duplicate join frames no longer run channel hooks again.
