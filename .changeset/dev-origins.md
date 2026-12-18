---
"@slotform/cli": patch
"@slotform/vite": patch
"@slotform/expo": patch
---

The Vite and Expo dev servers' origins stay trusted in dev when `app.origins` is set, so the configured port and the trusted origin always agree; `slotform dev` refuses before starting anything when two dev processes claim one port.
