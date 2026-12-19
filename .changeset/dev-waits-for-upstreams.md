---
"@slotform/cli": minor
"@slotform/vite": patch
---

`slotform dev` launches a process that forwards requests only once the dev processes it forwards to are ready. `ProcessSpec.proxiesTo` names the origins a process forwards to; Vite declares its proxy targets, so its "Local:" line and every request after it reach a backend that accepts connections instead of answering 502.
