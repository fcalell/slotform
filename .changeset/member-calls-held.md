---
"@slotform/auth": patch
---

Provider-owned organization calls (update, delete, set active, active member, member role and removal, invitation creation) refuse as missing unless the caller holds the organization under the app's membership condition, as the tenancy resolver does.
