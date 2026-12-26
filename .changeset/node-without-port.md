---
"@slotform/node": minor
---

Breaking: `node({ listen: false })` runs the services and boot tasks with no HTTP server, listener or socket, in `slotform dev` and in the build, and an option that needs a port is then a type error. Standard output is left to the app. A service gets `exposed` and `callAs` beside `call`. `runNodeServer` and `startNodeServer` take what listens as `http: serveHttp({ … })`, and leaving it out opens no port. The slots `serverPort`, `serverHost`, `serverListeners` and `serverBounds` are now `serverListen`, null for no port, and `serverDrain`. A server also stops in order when nothing is left to keep it alive, and says `slotform node: ready` once it admits work. The names of bundled threads no longer depend on the folder the app is built in.
