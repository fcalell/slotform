---
"@slotform/ui-core": patch
---

`useForm` checks a lost reply instead of submitting an unchanged draft twice, even when confirmation replaced the original button. Without a status reader, the form reports the uncertainty rather than resending.
