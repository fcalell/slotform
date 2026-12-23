---
"@slotform/cli": minor
---

Every command resolves one graph of the installed Slotform packages before it writes, and refuses two copies of one package, a required package or peer that is missing, and a peer outside its range, with the chain that leads to each. `slotform inspect` lists the graph, and on a linked app the packages the checkout built again since. `slotform link` reads a package as unbuilt when its `package.json` or TypeScript config changed after its last build, not only its `src/`.
