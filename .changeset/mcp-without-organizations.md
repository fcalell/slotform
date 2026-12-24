---
"@slotform/auth": minor
"@slotform/api": minor
"@slotform/node": minor
---

`auth({ mcp: true })` works without `organization`: a grant then acts for the person who gave it, and its `organizationId` is null. An ended grant is published without an organization.
