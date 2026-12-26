---
"@slotform/node": minor
---

`node({ bounds: { streamed: ["/rpc/files"] } })` names the paths whose raw route reads its body as it arrives and bounds it there, so a large upload is never held in memory. Every other path keeps `bounds.body`.
