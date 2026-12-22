---
"@slotform/node": minor
---

The Node server lets a browser keep a file under `/assets/` for a year, checks every other file each time, and answers 404 for an asset that is gone, where it sent the page. The page an upgrade replaced no longer lingers in a browser's cache.
