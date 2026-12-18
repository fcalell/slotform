---
"@slotform/node": minor
---

A channel takes `admit(conn)`, the application's decision on a join: a connection it refuses stays outside, receives nothing and has its messages on the channel dropped. A message from a connection that has not joined a channel is now dropped on every channel.
