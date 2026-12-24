---
"@slotform/auth": minor
---

Breaking: deleting an account happens whole or not at all. The user row is deleted in one statement that also refuses an organization's last owner, and the database takes the memberships, invitations sent, connected-app grants and consents with it; an OAuth client the user registered stays, without an owner. The foreign keys changed: run `slotform db generate` and apply the migration.
