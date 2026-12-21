---
"@slotform/screens": patch
---

A screen test no longer fails at file setup with "CDP Emulation.setDeviceMetricsOverride timed out" while the dev server is still transforming the app cold. Chrome holds a session's replies until the tab's test frame has loaded, and that load can outlast 30 s, so a call without its own deadline now waits as long as the browser answers its debugging endpoint, up to the test timeout.
