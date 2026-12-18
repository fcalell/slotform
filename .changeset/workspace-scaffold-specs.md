---
"@slotform/cli": patch
---

An app scaffolded inside the Slotform workspace gets `workspace:*` for every Slotform package a plugin's dependencies name (react-ui's `@slotform/ui-core` was `^<version>`), so it no longer installs a second, published instance beside the workspace's.
