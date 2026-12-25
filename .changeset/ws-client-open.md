---
"@slotform/node": minor
---

`createWsClient` takes `open`, the function that opens its socket in place of `new WebSocket(url)`, for a page that reaches its server through another process. `ClientSocket` is what that function returns.
