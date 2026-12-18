---
"@slotform/node": minor
---

A channel's `receives(conn)` decides each frame a joined connection would get, before it is sent: false sends nothing and leaves the connection outside the channel, so a revoked or narrowed authority stops delivery on the next frame rather than at the next join.
