---
"@slotform/auth": patch
---

Closed sign-up checks eligibility again once the account row exists: an account whose invitation lapsed or was cancelled between the check and the insert is removed and refused, on SQLite and D1 alike. `inviteMember` holds the invitation mail until its `write` succeeded, so a failed write sends nothing.
