---
"@slotform/db": minor
---

A d1 deploy refuses pending migrations that together add a shape and drop another (`DB_UNSAFE_ROLLOUT`): the worker now live serves while they apply and may still use what they drop. Deploy the addition first and the drop in a later deploy.
