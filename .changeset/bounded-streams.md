---
"@slotform/query": minor
---

Breaking: A stream read holds its latest chunks, at most 10,000 or 4 MiB, and draws those that arrive together at once. Its `onDone` takes nothing, and a `streamRead` `reducer` takes the chunks that arrived as a list. A stream that breaks off or misses a chunk continues after the last one read where its operation is `stream: "resumable"`, and is otherwise read again from its start; a `streamRead` `stream` takes `again`, called before it starts over. A first answer asked before a write or a live change reached what it reads is asked again.
