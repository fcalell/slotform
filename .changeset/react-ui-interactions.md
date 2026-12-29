---
"@slotform/react-ui": minor
---

React UI replaces Base UI with UI SDK. Nested popups close one at a time. Pickers show every result and let keyboard users reach a locked option to read its reason without selecting it.

**Breaking:** Remove imports of the raw `toasts` manager from `@slotform/react-ui/lib/toast`. Post with `toast(sentence, options)`, reuse `options.id` to replace a notice in place, and call `dismiss(id)` to take it down. Only the final notice's `onGone` runs on removal.

Failures stay first and every notice remains actionable when expanded. A hidden notice gets its full time when revealed. Hover, focus, an inactive window and a blocking dialog pause the clock.

Password fields keep leading and trailing spaces, including while revealed. Keyboard users can move eligible calendar events and open tips on focus. Filters report expansion separately from active filters. Sealed pages resize for nested panels and late search results.

Thread measures fewer messages while saving the reading position. Loaded replies stay mounted so scrolling preserves focus, expanded content and browser search.

Theme, accent, tree folds and column visibility follow changes in other tabs. System keeps following the device even when the app has a fixed default. Invalid saved accents fall back to the stylesheet. When storage is blocked, choices last for the current page.

**Breaking:** Replace `<a href={href} onClick={follow}>…</a>` with `<Follow><a href={href}>…</a></Follow>` from `@slotform/react-ui/lib/navigate`. Regenerate the app entry with `slotform generate`. The generated router binding replaces the separate `lib/not-found` binding. Custom navigation bridges no longer provide a `preloadRoute` stub.

Routed apps use the optional `@tanstack/react-router` peer for link navigation and intent preloading. Use `router.buildLocation({ to, params, search }).href` to check a destination against the app's route tree. Plain anchors no longer trigger document-wide preloading.
