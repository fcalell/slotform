# React UI library inventory

**UI SDK is the chosen interaction foundation.** See [integration evidence, measured costs and outstanding release checks](migration.md). Use its React components for overlays and its Core behaviors for specialized controls. [Keep loaded conversation rows mounted](#virtual-limit-mounted-rows-without-losing-the-reading-position) unless the host can preserve state and search across unmounts. Do not replace Grid, the small charts or the conversation runtime wholesale.

The comparisons below are the pre-migration baseline. Reviewed 142 public React components across 57 [entry points](../../../plugins/react-ui/package.json) at `135d3010`. Evidence below distinguishes the existing [showcase](../../../apps/showcase/src/components), isolated comparisons and source review. Temporary comparisons used synthetic content, including a frame running the repository’s seal function. Keep the approved prototype, [accessibility](../../../packages/ui-core/guide/accessibility.md), [actions](../../design/actions.md) and [recovery](../../design/operations.md) as constraints, not vendor defaults.

## Interaction foundation

### Can UI SDK be the only interaction library?

The deciding distinction is between highlighting a choice and allowing it to be chosen. Stock Select treats them as one state for disabled choices. UI SDK Core separates them. This avoids combining different dismissal systems for menus, mentions and pickers. Native controls still win when they need no coordination. TanStack remains an independent data and rendering decision.

| Candidate | What it removes | What remains |
| --- | --- | --- |
| Base UI plus SDK gestures | Base UI supplies filterable Select with reachable disabled choices, conventional overlays and Tooltip. SDK supplies direct manipulation. | Maintain both systems. Either retain custom caret suggestions or introduce SDK popups alongside Base UI. Filterable Select is preview. |
| Stock UI SDK React | One family of ready-made controls, including caret suggestions. | [Select](https://ui-sdk.dev/docs/react/components/select) skips disabled explanations. Toast orders by arrival. Neither matches the current contract. |
| UI SDK React plus its public Core behaviors | One popup system across conventional controls and Writer. One option navigator for choice surfaces. Shares gesture, announcement and focus helpers. | Compose the option interaction and notice policy. Keep action ownership, layout, routing and persistence semantics in Slotform. Both SDK packages are beta. |

### Filters and Pick

**What changed the recommendation.** In an isolated Chrome comparison with a searchable child inside a parent popover, both engines returned focus to the child trigger, then the parent on successive Escapes. [Base UI](https://base-ui.com/react/components/select) highlighted the first option then the disabled middle one. SDK Select started on the first and skipped to the last. Adding only semantic disability and refusing a selection is not sufficient. In the installed SDK, single selection also requests closure independently, and an unchanged value can bypass the change callback. Cancelling both requests worked for a changed value in isolation but depends on pairing events. Do not build that adapter.

**Supported alternative, exercised in Chrome:** compose [Core Listbox](https://ui-sdk.dev/docs/core/behaviors/create-listbox) and [Selection](https://ui-sdk.dev/docs/core/behaviors/create-selection#keep-items-out) using [React parts](https://ui-sdk.dev/docs/react/custom-parts). Listbox moves the highlight and owns active IDs. A locked row exposes `aria-disabled` and the reason, but stays navigable. Selection’s `selectable` predicate prevents the change. This is a public composition API, not an override of Select internals.

- Single: Down moved the input’s active descendant to the locked reason. Enter caused no change or close. Down then Enter selected the last item once, closed the child and returned focus to its trigger.
- Multiple: Enter on a selected locked item left it selected. Choosing the last item retained both. Filtering down to the locked result kept it reachable. The public Selection demo independently showed the same distinction with real focus rather than an input.

Use SDK [Popover](https://ui-sdk.dev/docs/react/components/popover) and one composed list behavior across Pick, SelectRow, SelectRowMulti, PickMore, PickFrom and Switcher where they show choices. Use Menu for actions, not to simulate a listbox. Keep [group and result ranking](../../../plugins/react-ui/src/ui/lib/options.tsx), remote results, [free entry and creation](../../../plugins/react-ui/src/ui/components/pick/index.tsx), optimistic selection and rollback. Preserve reselecting a current item if it must fire an action. Do not introduce a second selected-value store. Verify composition, stale remote results, focus when results disappear, long lists and screen-reader speech.

**Migrate the parent and child together.** The old capture-phase Escape stack treated portalled children as outside presses. Filters, GridColumnPicker, Switcher, Writer and [Opener](../../../plugins/react-ui/src/ui/lib/opener.tsx) now rely on one popup hierarchy. [Core Listbox](../../../plugins/react-ui/src/ui/lib/options.tsx) owns keyboard navigation.

**Local matching.** Pick and Writer use UI SDK Text Match in contains mode, not fuzzy search. An exact full title ignoring case ranks first, then prefixes, then other title matches. Line and group matches count from three characters. Groups rank by their best result. Tied groups and options keep their original order. Remote Pick results bypass ranking. Accent matching depends on locale: `a` matched `ä` in English but not Swedish, and `n` matched `ñ` in English but not Spanish.

**Pick in Chrome.** Across groups, `cafe` put “Cafe” before “Café” and `café` reversed them. Enter after `pro` chose “Pro” over “Project planning”. With “Café” as the only match for `cafe` in English, Enter chose “Café”. Down then Enter or a click on Use saved `cafe` once. Use was the last list option, not another Tab stop. With no matches it was the default. The first remote result became the default on arrival. After Down moved the highlight to Use, more results left it there.

### Base UI surface in the baseline

| Current use | UI SDK replacement | Boundary |
| --- | --- | --- |
| [Dialog](../../../plugins/react-ui/src/ui/components/dialog/index.tsx) | Controlled [AlertDialog](https://ui-sdk.dev/docs/react/components/alert-dialog) | Preserve the supplied footer and safe initial focus. Do not hand decisions or retries to a promise-based confirmation helper. |
| [Shell drawer](../../../plugins/react-ui/src/ui/components/shell/index.tsx) | Side-positioned [Dialog](https://ui-sdk.dev/docs/react/components/dialog) | Retain route and breakpoint dismissal. A drawer with new swipe or snap behavior is not the same interaction. |
| [Menu](../../../plugins/react-ui/src/ui/components/menu/index.tsx) | Explicitly nonmodal [Menu](https://ui-sdk.dev/docs/react/components/menu) | Render links as anchors. Keep blocked reasons focusable. Slotform invokes and recovers actions, not SDK pending state. The menu must close when its trigger disappears. |
| [Notices](../../../plugins/react-ui/src/ui/components/notices/index.tsx) and [posting](../../../plugins/react-ui/src/ui/lib/toast.ts) | One Slotform queue with lower-level gesture and announcement helpers | No second queue. See the timing and priority evidence below. |

**Chrome evidence:** in a controlled alert dialog opened by an external button, initial focus went to Cancel, Tab cycled within the dialog, and Escape returned focus to the external button. Menu arrows reached a disabled item with its explanation. These were unstyled examples, not the responsive Shell or real routing and actions.

**Mobile Shell:** Keep the side-positioned Dialog. In Chrome at 320 px in light and dark, it and [Drawer](https://ui-sdk.dev/docs/react/components/drawer) both opened a 288 px panel, focused Home, held focus inside and returned it to the opener on Escape. Widening to 1920 px closed both. A simulated mouse drag moved Drawer 248 px and dismissed it. The prototype has no drag gesture. Disabling dragging kept the panel still but added a viewport and gesture handling that the menu does not need.

**Returning to a route.** In Chrome with a disposable router, the [Shell](../../../plugins/react-ui/src/ui/components/shell/index.tsx) menu stayed open until navigation resolved, then closed. Back and Forward no longer reopened it. A draft in the same pane kept its value and input element. After reopening, Escape and Close returned focus to Places. Widening then narrowing the window left the menu closed.

### Sealed pages are the first integration gate

Temporary Chrome frames used the same [sandbox flag](../../../plugins/react-ui/src/ui/components/sandbox/index.tsx) and the actual [seal renderer](../../../plugins/react-ui/src/ui/lib/sealed.tsx) with a minimal resize host, not the full application stylesheet or transport.

- With SDK Popover and Select at 320 and 1920 px, the host stayed 101 px tall for a list with 132 px of content. With the composed Core picker at 320 px, the nested panel spanned −112 to 41 px. It was clipped above the frame. The Base UI comparison grew to 260 px, but did not prove correct placement.
- The [top layer](https://ui-sdk.dev/docs/core/behaviors/create-popup) does not escape an iframe. Current sizing reads the bottom of an already flipped panel. The Base UI special case instead reuses the first open trigger. Neither represents nested space demand.
- Manually reserving the body height plus both natural panel heights and clearance grew the Core frame to 307 px. The child then spanned 120 to 273 px with input focus intact. This demonstrates the cause, not a complete sizing algorithm.
- With stock SDK Select at 320 px, each Escape dismissed one layer. Only the next Escape reached the host. The Core pair also closed without leaking Escape. Check [host forwarding](../../../plugins/react-ui/src/ui/lib/sealed.tsx) during IME composition.

The [integrated renderer](migration.md#integration-evidence) measures natural bounds relative to each trigger and parent panel. The recorded heights are observations, not constants.

### Notices: own visible order and lifetime together

- **Showcase:** in [Failed](../../../apps/showcase/src/components/notices.stories.tsx#L141), News raised the count, then disappeared behind the failure after its timeout. Dismissing the failure revealed nothing. In Usual, repeated Failed replaced the same ID. Adding 20 Long failures and expanding showed 21 entries, with the original failure inert, including Retry.
- **Cause:** [Base UI](https://base-ui.com/react/components/toast) starts timers before display ranking. Its limit applies by insertion order. The prototype starts the timer when a notice mounts (`packages/prototype/src/parts/notice.tsx:29` in Stead). Increasing the limit alone misses the timer and focus problems.
- **Comparison:** [UI SDK Toast](https://ui-sdk.dev/docs/react/components/toast) pauses queued timers, but an isolated toaster put a later polite success ahead of a persistent assertive failure. Priority governs announcements. The region slices the queue before rendering. Dismissal is not final removal. CSS reordering cannot fix timer eligibility or focus. [Sonner](https://sonner.emilkowal.ski/toaster) exposes stack size and expansion, [React Aria](https://react-aria.adobe.com/Toast) a queue, and [Radix](https://www.radix-ui.com/primitives/docs/components/toast) controlled roots with their own dismissal system. None removes the need to decide visibility.
- **Recommendation:** own ID replacement, newest failure first, expanded order, visible lifetime and removal together. Reuse SDK announcement and drag helpers only if they preserve swipe, focus, pause and reduced motion. Do not extend an actual undo deadline. Verify retry, dismissal while a modal is open and one removal callback after exit.

### Direct manipulation

| Area | Finding and recommendation |
| --- | --- |
| [Order](../../../plugins/react-ui/src/ui/components/order/index.tsx) | The showcase moved the first row immediately on Down and kept handle focus. The [UI SDK reorder](https://ui-sdk.dev/docs/core/behaviors/create-reorder) demo used pickup and drop. Its core `move` call committed adjacent and end moves and ignored a no-op in isolation. Use that for arrows and Home/End, bind dragging to the handle, save once on changed drop. Keep asynchronous rollback and reduced-motion behavior. No pointer or rollback integration was exercised. |
| [Canvas](../../../plugins/react-ui/src/ui/components/canvas/index.tsx) | [Viewport](https://ui-sdk.dev/docs/core/behaviors/create-viewport) is the strongest companion: pan, pinch, wheel zoom, coordinate conversion, fit and reveal. Check initial framing, nested interactive children, click suppression and focused-item reveal before replacing handlers. |
| [WeekHours](../../../plugins/react-ui/src/ui/components/week/index.tsx), Days | [Spans](https://ui-sdk.dev/docs/core/behaviors/create-spans) separates move from edge resize. Omit resize handles and do not forward delete or resize shortcuts. Keep overlap layout, eligible events, 15-minute moves, half-hour creation, keyboard creation time and link clicks. [Calendar](https://ui-sdk.dev/docs/react/components/calendar) is a candidate for date navigation, not a replacement for the folded week or schedule. |

## TanStack and rendering

### Virtual: limit mounted rows without losing the reading position

[Thread](../../../plugins/react-ui/src/ui/components/thread/index.tsx) mounts every row. CSS skips offscreen paint, not mounting. [Follow-to-end](https://ui-sdk.dev/docs/core/behaviors/create-stick-to-bottom) does not reduce the number of mounted rows.

In a disposable Chrome list with [TanStack Virtual](https://tanstack.com/virtual/latest/docs/chat), 1,000 variable-height rows, a 320 px viewport, stable keys, end anchoring, append following and overscan 3, only 12 rows mounted at the midpoint. Key 500 stayed at offset 0 after prepending 50 rows and appending another. At the end, appending and then growing the last row by 49 px both left zero gap. This demonstrates anchoring, not frame rate or accessibility.

**Integration comparison.** A disposable Chrome page put 400 identical Slotform [Fold](../../../plugins/react-ui/src/ui/components/row/index.tsx) controls in the actual Thread and in a TanStack Virtual list with measured heights, stable keys, overscan 3 and a 320 px viewport. The windowed list mounted 9 controls at the top and 13 farther down. After opening and focusing the first row and scrolling it away, Thread retained focus and expansion. The windowed list moved focus to the document body and the row came back collapsed. From the top, Chrome’s `window.find` found message 305 in Thread but not in the windowed list. These observations concern browser search and focus, not a screen reader.

Slipped fetches 40 turns per page, not 40 rows. Archives can load more. The live transcript includes row-local Undo results and disclosures. Pinning the focused row alone cannot preserve arbitrary row state or make unmounted text searchable. [TalkPanel](../../../plugins/react-ui/src/ui/components/talk-panel/index.tsx) follows count changes independently.

**Reading position:** [Thread](../../../plugins/react-ui/src/ui/components/thread/index.tsx#L103) searches the mounted rows by their bottom edge. At five scroll positions a binary search on ordered row bottoms identified the same message as walking from the start. Near the end that took 8 row-bound reads instead of 395. This reduces layout reads, not mount cost; it is not a frame-time benchmark. Chrome restored the same message and a nonzero offset after reopening. The trailing work area did not overwrite the saved key. Reconsider windowing if the host owns durable row state and full-history search, and keyboard and announcement behavior survive recycling.

### Markdown: keep the current parser and renderer

Compared [Prose](../../../plugins/react-ui/src/ui/components/prose/index.tsx) with disposable React adapters using the same table, task tick, citation, link and copy controls. The inputs were the Showcase sample and focused cases for dialect, whitespace and citations. These measurements include the adapters and shared controls, unlike the [isolated library sizes](#size-evidence). Minified browser ESM, sealed export condition, React and React DOM external, no CSS. Timings are ranges of three warm Chrome runs, each the median of five batches of 20 fresh mounts. They measure synchronous rendering, not paint or streaming.

| Renderer | Gzip KiB | Mount, ms | Difference in the samples |
| --- | ---: | ---: | --- |
| marked 18.4.4 | 42.8 | 0.21–0.24 | Baseline: Setext headings, indented code, named entities and the complete fence label. |
| React Markdown 10.1.0 and remark-gfm 4.0.1 | 58.8 | 0.78–0.86 | Matched those cases. Stripping the code renderer’s synthetic newline also lost one newline relative to the baseline on a fence ending in a blank line. |
| TanStack Markdown 1.2.4 with [autolinks](https://tanstack.com/markdown/latest/docs/core-concepts/syntax-profile) | 16.1 | 0.19–0.24 | Bare HTTP links worked. A Setext heading became prose, a named entity remained literal, and an indented code citation became an active source button. The adapter also lost the fence metadata. |

All three rendered literal HTML, alt text without image elements or preloads, working source buttons outside code, task ticks and the numeric table. The two replacement adapters had to unpack React children to recover cells, checkbox state and code. That is a more fragile boundary than typed tokens. [marked-react](https://github.com/sibiraj-s/marked-react) 4.0.1 takes Markdown text and depends on marked 17, not the current 18. Do not downgrade or ship both parsers.

Reconsider React Markdown if a shared syntax-tree pipeline removes that reconstruction and preserves copy text. Reconsider TanStack for a deliberately narrower input dialect, not as a transparent swap for user documents or assistant responses.

### Where a library changes the result

| Candidate | Observed difference | Recommendation |
| --- | --- | --- |
| [Table](https://tanstack.com/table/latest/docs/framework/react/guide/row-selection) | With pages A/B and C/D, selecting A then Shift-selecting D through the library handler selected all four. [Grid](../../../plugins/react-ui/src/ui/components/grid/index.tsx) selects only A and D. The library uses pre-pagination display order. [useGrid](../../../plugins/react-ui/src/ui/components/grid/state.ts) receives columns but not data. | Keep current page-local selection and simple sorting. Adopt Table if grouping, filtering or complex sorting justify one data-aware model. Disable built-in range handling unless the policy changes. Keep stable IDs, saved visibility and narrow list rendering. Static Table needs no engine. |
| [Charts](https://tanstack.com/charts/latest/docs/guides/tooltips-and-focus) | An isolated flat series rendered at mid-height (48 of 96 px). [Trace](../../../plugins/react-ui/src/ui/components/trace/index.tsx) puts it at 90 px. Trace resets on pointer leave, while [Columns](../../../plugins/react-ui/src/ui/components/columns/index.tsx) and Stacked retain selection. | Keep the small charts. They use a native range or focusable buttons, not a tooltip. Revisit for shared axes, irregular scales or grouped focus. Then feed focus into existing headings and legends and specify flat domains. Shares, Meter and Wave do not need an engine. |
| [UI SDK Progress](https://ui-sdk.dev/docs/react/components/progress) | In Chrome’s accessibility tree, named progress bars changed a button from “Upload 31%” to “31% Upload 31%” and a link from “Copying In progress” to “Working Copying In progress”. Both versions kept the 18 px rings. | Keep [Progress and Working](../../../plugins/react-ui/src/ui/components/progress/index.tsx) decorative where adjacent text conveys status. A standalone reading needs its own accessible name. These are browser names, not screen-reader speech. |
| [UI SDK Meter](https://ui-sdk.dev/docs/react/components/meter) | Chrome exposed one named meter in both versions. At 99.9% the native value was 99.9 of 100. The SDK exposed 0.999 of 1 but rounded its default value text to “100%”. | Keep the [native meter](../../../plugins/react-ui/src/ui/components/stats/index.tsx). It preserves precision without custom formatting. The 6 px bars matched in fill width and color across five readings at 320 and 1920 px in light and dark. |
| [Markdown](https://tanstack.com/markdown/latest/docs/core-concepts/syntax-profile) | The adapters differ in dialect, code text and cost. | [Keep marked](#markdown-keep-the-current-parser-and-renderer). |
| [Streaming Markdown](https://tanstack.com/markdown/latest/docs/guides/ai-streaming) | The TanStack extension reparses the accumulated response. [Streamdown](https://streamdown.ai/docs) static rendering introduced its own code controls including download. | Do not put either on every Prose path. Compare incremental rendering only if live output dominates measured cost. |
| [Highlight](https://tanstack.com/highlight/latest/docs/guides/markdown-pipelines) | The [story fence](../../../apps/showcase/src/components/prose.stories.tsx#L19) label `backup-photos.sh` normalized to plaintext, while `sh` resolved to shell tokens. | Keep plain code unless the owner approves highlighting. Then use core with selected grammars, separate displayed name from language and copy the original text. |
| [Pierre Diffs](https://diffs.com/) and jsdiff | Appending a second object to a formatted JSON array gave 3 added and 0 removed lines in both default Pierre parsing and jsdiff structured patches. [Slotform](../../../packages/ui-core/src/line-diff.ts) showed 4 added and 1 removed, keeping the new object whole and showing the comma change. | Keep jsdiff for matching and local boundary adjustment for readability. Neither default replaces it. Reconsider Pierre for a full review surface, not this compact diff. |

### AI is not the conversation model

Use [TanStack AI](https://tanstack.com/ai/latest/docs/ui/react) only in a host that chooses its transport and message lifecycle. The React hook delegates sending, stopping, tool results and approvals to its client. The UI entry also supplies chat layout and part renderers. Prefer the headless hook with a typed mapping to existing messages, tool results and approvals. Do not duplicate sending or lose the distinction between failed and unknown outcomes. No provider or live inference was used. [Generative artifacts](https://tanstack.com/ai/latest/docs/generative-ui/index) do not replace Sandbox isolation.

## Forms, editing and host behavior

| Area | Recommendation and constraint |
| --- | --- |
| [Writer](../../../plugins/react-ui/src/ui/components/writer/index.tsx) | Prefer [Trigger Menu](https://ui-sdk.dev/docs/react/components/trigger-menu) on a controlled textarea. In Chrome typing a mention and pressing Enter inserted the name and trailing space into both native and React values. A browser undo command restored the typed prefix in both. The simulated keyboard shortcut did not, so verify real keyboard undo. Preserve punctuation-aware spacing, manual insertion, grouped results and the lost-mention mirror. [Token Input](https://ui-sdk.dev/docs/react/components/token-input) would replace the plain string with atomic tokens. |
| Files, Composer | [File Input](https://ui-sdk.dev/docs/react/components/file-input) can unify picker, paste and drop. Preserve mixed clipboard text, file descriptors, recovery and upload ownership. |
| Field, Password, OneTimeCode | [Field](https://ui-sdk.dev/docs/react/components/field) links labels and errors. [Password Input](https://ui-sdk.dev/docs/react/components/password-input) owns reveal, not normalization. [OTP Input](https://ui-sdk.dev/docs/react/components/otp-input) retains one native input with slots. Validate autofill, paste, focus and error announcement on devices before replacing native inputs. |
| Tip, Segments, Fold, chart controls | Prefer [Tooltip](https://ui-sdk.dev/docs/react/components/tooltip) for hover and focus, never as the only name. Use [roving focus](https://ui-sdk.dev/docs/core/behaviors/create-roving-focus) where arrows only move focus. [Segmented Control](https://ui-sdk.dev/docs/react/components/segmented-control) normally changes choice with arrows, unlike [Segments](../../../plugins/react-ui/src/ui/components/segments/index.tsx). Do not trigger new writes. See [Fold integration and checks](migration.md). |
| Slider | [UI SDK Slider](https://ui-sdk.dev/docs/react/components/slider) owns the gesture. [Shared previews](migration.md#slider-preview-and-commit-are-distinct) keep labels and handles together through cancellation, release and rollback. |

Keep Query at the query plugin, Hotkeys for application shortcuts and Pacer for noisy reads, never write ordering. No component-level case for Store, DB or Redact.

### Switch, Check and Grid: keep each action reachable

In Chrome, Space toggled [Switch](../../../plugins/react-ui/src/ui/components/switch/index.tsx) and [Checkbox](../../../plugins/react-ui/src/ui/components/check/index.tsx) once. Enter now follows form submission for both instead of toggling a switch. Outside a form it did nothing. Reset preserved pending values without writing. When two saves failed newest first, the earlier pending value returned, then the original. The setting label toggled its switch once and the hint described it. Opening a split row did not toggle it.

At 320 and 960 px, [Grid](../../../plugins/react-ui/src/ui/components/grid/index.tsx) kept all eight Choose and Open actions in four rows reachable by Tab. Up and Down stayed on the same action. Shift-click selected A through C and cleared the range in reverse. Shift-Space also selected A through C in the narrow list. In the table, Down on Actions opened the menu and Escape returned focus without changing selection.

In isolated comparisons, [Grid Focus](https://ui-sdk.dev/docs/core/behaviors/create-grid-focus) and [vertical roving focus](../../../plugins/react-ui/src/ui/lib/rove.ts) each gave those eight actions one Tab stop. Grid Focus also claimed horizontal arrows, End and Page Down. Vertical roving wrapped from Choose A to Open D on Up. Keep the table and list’s local Up and Down handler. Reconsider active-cell state if the product needs a single Tab stop or movement to unmounted rows.

### Appearance and avatars

In Chrome, fieldset legends named the Theme and Accent radio groups. The form kept its named input without generated “on” fields. Fractional and zero hues remained numbers through keyboard selection and rollback. Avatar kept one accessible name, waited for missing or failed images to show initials, and retried a failed address after a source change. Appearance controls and avatars matched baseline geometry in light and dark at 320 and 1920 px.

### Stepper: separate arithmetic from button behavior

**Implemented.** [Stepper](../../../plugins/react-ui/src/ui/components/stepper/index.tsx) keeps its native buttons, output and [held value](../../../plugins/react-ui/src/ui/lib/act.ts). [Core number helpers](https://ui-sdk.dev/docs/core/number) step from the minimum and stop at the last full step. Slipped accepts values between steps. They stay visible until a press moves to the next grid point in that direction.

In a disposable Chrome comparison over 0 to 1 by 0.3, the original Raise button pressed twice from 0.6 sent 0.8999999999999999 then 1.2. Core sent 0.9 once. Starting at 1, Core and native number inputs both stepped down to 0.9 rather than subtracting 0.3 to reach 0.7.

In the updated component over 0.05 to 0.39 by tenths, Space then Enter moved 0.15 to 0.25 then 0.35. Raise kept focus and another Enter sent nothing. The first failed save left 0.35 visible. The second restored 0.15. A simulated mouse hold sent nothing until the click, which saved 0.05 once and kept focus on Lower. From 0.17, Raise sent 0.25.

Without an editable field, Tab skipped both [Number Input](https://ui-sdk.dev/docs/react/components/number-input) buttons. A focused button lost focus at its limit. A simulated mouse hold sent two changes before release. Using the controller with the existing buttons avoided repeat presses but added a hidden input and still needed the same limit checks.

### Preferences: UI SDK Core for scheme and storage

**Implemented.** [createColorScheme](https://ui-sdk.dev/docs/core/behaviors/create-color-scheme) resolves the theme and `createLocalStorage` notifies readers. Both are experimental in UI SDK Core 0.1.0-beta.26. The [React Preferences component](https://ui-sdk.dev/docs/react/components/preferences) sets attributes for a finite set of choices. It cannot replace a numeric hue, dynamic maps or Slotform’s pre-React document setup.

| Chrome comparison | Result and consequence |
| --- | --- |
| Dark OS, app configured light | Previously, a reload discarded an explicit System choice. Now the [head script](../../../plugins/react-ui/src/node/mode.ts) and [useLook](../../../plugins/react-ui/src/ui/lib/look.ts) both distinguish System from an absent choice. In a frame, changing the preferred scheme changed System but not a fixed choice. |
| Saved hue | A finite SDK palette discarded 163.25. Slotform kept it before React and after reload. Both paths rejected `218oops`, −37 and 360 and restored the stylesheet value. |
| Other documents | The old cache stayed stale. A second tab running the built Showcase followed mode and accent changes and clearing without opening settings. Same-origin frames also followed folds and column changes. Valid entries in mixed records survived. Same-document writers must use the SDK, not raw browser writes. |
| Sandboxed document with storage denied | SDK scheme retained changes, but raw SDK storage returned false without notifying. [Saved choices](../../../plugins/react-ui/src/ui/lib/saved.ts) retain only failed writes in memory. All four settings changed in the restricted frame. |

The SDK boot script sets a data attribute, not the root dark class and accent property [Sandbox](../../../plugins/react-ui/src/ui/components/sandbox/index.tsx) forwards. Keep the CSP-hashed head script. The generated entry subscribes for the document’s lifetime because an unsubscribed scheme can stay stale until settings remounts. The isolated appearance entry with validation measured 7.6 KiB gzip, not the SDK-only increment below.

### TanStack Form: centralize the editing contract in Slotform

**Adopted in UI Core.** Slipped's connection and mail editors use the [shared hook](../../../packages/ui-core/guide/behavior.md#editing-a-draft) without importing TanStack. UI Core can serve web and native controls. Query supplies write outcomes and recovery, not field state. TanStack manages ordinary values and [form-level checks](https://tanstack.com/form/latest/docs/framework/react/guides/validation), not the authoritative [operation contract](../../design/operations.md). See the [integration evidence and costs](form.md).

Disposable comparisons with TanStack React Form and Form Core 1.33.6 (MIT):

| Comparison | Result and consequence |
| --- | --- |
| [TextSetting and EditForm](../../../plugins/react-ui/src/ui/components/form/index.tsx) in Chrome | Changing a start value displayed the dependent end error and marked the input invalid. Reverting cleared both. `isDirty` stayed true while `isDefaultValue` returned to true. Use comparison to the saved draft, not edit history, for unsaved changes. |
| Conditional fields in Form Core | Unmounting the end field removed its error but left its invalid value in the submitted draft. Form-level validation blocked it even if never mounted. Server field errors assigned before first mount disappeared. Surface errors for collapsed active fields in a visible summary. Exclude inactive fields, especially secrets. |
| Pending writes | Two direct submissions invoked the callback twice. Slotform’s existing submit guard admitted one. A newer edit survived completion, but resetting to the saved snapshot erased it. Form success also remained true when the callback set server errors and resolved. Keep Slotform’s guard and outcome handling. Never reset a newer draft. |
| [Held writes and retry](../../../plugins/query/src/acts.ts) | With a simulated unreachable send, a direct action retained the held callback and safe retry. An action calling `form.handleSubmit()` lost both because validation yielded before the send started. Calling the action from validated submission retained both. This was an isolated single-send comparison, not a server transaction. |

The installed Form Core emits state and options to the development event client on mount and on request (`@tanstack/form-core/src/FormApi.ts:1659`). Keep credentials out of vendor state and options, not just out of serialized submissions.

**Incremental size:** adding Core scheme, storage and boot-script exports to the same settings controls cost 2.1 KiB gzip. Including React Preferences brought that to 2.6 KiB. TanStack Form hooks alone added 16.0 KiB to those controls. Minified browser ESM, React and React DOM external, no splitting or adapters. These are export comparisons, not application transfer sizes.

### Router: use TanStack Link inside routed applications

[Follow](../../../plugins/react-ui/src/ui/lib/navigate.ts) uses [TanStack Link](../../../plugins/react-ui/src/ui/lib/router.tsx) for routed apps. [Intent preloading](https://tanstack.com/router/latest/docs/framework/react/guide/preloading) belongs to the link. On a disposable Chrome page with TanStack React Router 1.171.0, focusing then immediately blurring a link still ran the destination loader with the former document listeners. Both TanStack Link and shared handlers on the anchor cancelled it. Sustained focus ran the loader in all three cases.

| Production React, median synchronous mount in Chrome, 11 samples | 100 links | 1,000 links |
| --- | ---: | ---: |
| Native anchor with the original click handler | 0.3 ms | 2.1 ms |
| Native anchor with shared intent and click handlers | 0.4 ms | 2.4 ms |
| Native anchor using only handlers from useLinkProps | 1.2 ms | 8.2 ms |
| TanStack Link with intent | 1.3 ms | 9.5 ms |

These are synthetic mounts, not page timings. The larger case is not a product requirement. Prefer Router owning navigation and intent to maintaining another set of handlers.

**Integration comparison.** Stock Link changed a parent link’s `aria-current="true"` to `page` and serialized repeated query keys as a JSON array. In Chrome, [createLink](https://tanstack.com/router/latest/docs/framework/react/guide/custom-link) with a UI SDK anchor host preserved the original DOM address, selection, class and ref. A cancelled click stayed put. The callback ran once on navigation. Router normalized the repeated keys on navigation exactly as it already does for `navigate({ href })`. A parameter containing a slash, question mark and space reached the loader intact. Outside the router, focusing an ordinary anchor started no load.

**Type boundary.** Against the generated Showcase route tree, TypeScript rejected a misspelled route and missing project ID for both `createLink` and `router.buildLocation`. Both rejected a string for numeric search input on a separate route with a search schema. Showcase uses [one typed destination](../../../apps/showcase/src/app/lib/projects.ts) for navigation and for building addresses for [shared descriptors](../../../packages/ui-core/src/descriptors.ts) without importing web routing into UI Core. A string supplied directly is not route-checked.

**Host boundary.** Browser bundles of the affected components contained no Router modules in standalone or sealed mode. In Chrome, Slipped’s sealed piece runner sent the page and decoded parameters to its parent over the message port, leaving the document in place. In a routed tree, brief hover and focus cancelled preloads, menu selection closed the menu and navigated, and moving a calendar event with the keyboard did not navigate.

Preloading a catch-all route did not render the nested destination until navigation. Slipped resolves its main pages inside that route and warms their modules separately. Router intent can warm a distinct route or start its loader, not those nested imports or component queries.

## Defects found in the baseline

| Evidence | Finding |
| --- | --- |
| Chrome, existing showcase | [Password](../../../plugins/react-ui/src/ui/components/field/index.tsx) trimmed a five-character sample to three on blur. The live callback already trims on change. Preserve raw password input even while revealed. |
| Chrome, existing showcase | [Filters](../../../plugins/react-ui/src/ui/components/filters/index.tsx) reported expanded after closing with an active filter. Active styling and expansion are separate states. |
| Chrome, existing showcase | Notices lost a hidden update and exposed an inert failure as detailed above. |
| Source | [Switcher](../../../plugins/react-ui/src/ui/components/tree/index.tsx) could not search past the former 60-item cutoff. The same cap contradicted the [remote result contract](../../../plugins/react-ui/src/ui/components/pick/index.tsx). |
| Source | [WeekHours](../../../plugins/react-ui/src/ui/components/week/index.tsx) only moved events with a mouse. [Tip](../../../plugins/react-ui/src/ui/components/tip/index.tsx) appeared only on hover. |

## Size evidence

Compared packages outside the repository with install scripts disabled. The sampled packages declared MIT or Apache-2.0 licenses. Gzip KiB, minified browser ESM, esbuild 0.28.2, React and React DOM external, no code splitting, CSS or application adapters. These are grouped export samples, **not production deltas**. Versions: Base UI React 1.10.0, UI SDK React and Core 0.1.0-beta.26. The showcase ran from a sibling worktree at the same revision with matching component, story and UI-core sources.

For a foundation decision, compare the **same responsibilities**, not the isolated price of a picker. The common set includes UI SDK Core listbox, selection, primitive composition, reorder, viewport, spans, roving focus, announcements and drag. Each column adds that vendor’s dialog, alert dialog, menu, popover and tooltip parts. Neither includes a vendor toast queue or stock select. The extended set adds the same SDK file intake, calendar, password, OTP, field, slider and preferences exports to both.

| Matched browser ESM exports, gzip KiB | Base UI overlays + SDK behaviors | SDK throughout |
| --- | ---: | ---: |
| Common set | 104.1 | 97.5 |
| Extended set | 139.1 | 131.1 |
| Extended set plus SDK Trigger Menu | 174.0 | 143.8 |

The last comparison measures the combined export cost of mixing popup families, not a recommendation to mix them. A smaller Base UI project that leaves more interaction code local can ship fewer library bytes. See the [consuming routes and sealed bundles](migration.md#bundle-cost). No claim about total code removed follows from these numbers.

| Individual export sample | Gzip KiB |
| --- | ---: |
| TanStack React Virtual 3.15.4 / React Table 9.3.8 with sort, paging, visibility and selection | 13.2 / 15.5 |
| Current Columns, Stacked, Shares and Trace / TanStack Charts 1.6.1 React, bars, lines, stacking, scales and tooltip | 2.3 / 42.0 |
| marked 18.4.4 lexer / TanStack Markdown 1.2.4 React / React Markdown 10.1.0 with remark-gfm 4.0.1 / Streamdown 2.8.4 | 20.5 / 6.8 / 49.7 / 192.5 |
| TanStack Highlight 1.2.12 core with TypeScript / full highlight | 4.2 / 27.0 |
| Pierre Diffs 1.7.3 file parser / TanStack AI React 1.5.0 useChat | 14.1 / 62.0 |

## Component families

The current [57 component entry points](../../../plugins/react-ui/package.json#L56) export 143 components, excluding hooks, contexts, types, constants and helpers outside `components/*`. Direct imports in the audit covered 136 names in 66 Showcase files and 116 in 295 Slipped server files.

Component names group related variants in completion. [SelectSetting](../../../plugins/react-ui/src/ui/components/form/index.tsx#L104) and SelectSettingMulti match SelectRow and SelectRowMulti, even when the single choice uses segments. [ActionsInline](../../../plugins/react-ui/src/ui/components/button/index.tsx#L112) groups controls in a line. Actions lays out a pane footer with an optional status or question.

Shared vocabulary alone does not make a variant. [StepCount](../../../plugins/react-ui/src/ui/components/stepper/index.tsx#L68) shows page progress, not the value of a numeric Stepper.

## Coverage

Public component exports grouped by behavior. Excludes hooks, contexts, types and constants. Components without a replacement opportunity stay as composition, platform controls or existing specialist integrations. No new public configuration is proposed.

| Area | Components |
| --- | --- |
| Overlay, choice and disclosure | Dialog, Menu, Notices, Filters, Pick, PickOne, SelectRow, SelectRowMulti, PickMore, PickFrom, Switcher, Tree, Tip, Segments, Accordion |
| Motion and dates | Order, Canvas, Days, DayPick, WeekHead, WeekHours |
| Navigation and page layout | Gate, Shell, Panes, Confirm, Pane, CanvasPane, TextLink, Search, ModeChoice, AccentChoice |
| Fields and file intake | TextBox, Password, OneTimeCode, FileField, FileBox, Label, Checkbox, CheckboxRow, Switch, SwitchRow, Slider, SliderRows, EndRow, SliderRow, Stepper, StepCount, FileLine, DropHere, FileButton, Pictures, Picture |
| Editing and conversation | Writer, ComposerStrip, Composer, ComposerButton, Thread, Day, Said, Reply, Answers, TalkPanel |
| Forms and settings | TextSetting, Between, OneOf, SelectSetting, SelectSettingMulti, Weekdays, TextList, EditCard, CardPart, CardNote, EditRow, EditForm, TextRow, ListRow, Form, Part, Setting, SwitchSetting, Card |
| Actions and feedback | Button, ButtonIcon, ButtonText, ActionsInline, Actions, StatusLine, Prove, ActBox, CopyBox, CopyButton, Loading, LoadingRows, LoadingText, LoadingTalk, RowFailed, Progress, Working, Stages |
| Data and content | GridColumnPicker, Grid, ChosenLine, Table, Prose, CiteMark, Cite, Cited, Diff |
| Charts and compact indicators | Columns, Shares, Stacked, Trace, Stats, Meter, Wave, Recording |
| Presentation and shared rows | Avatar, AvatarStack, Icon, Slot, Group, Row, ControlRow, Fold, Lines, RadioGroup, Choice, Tick, Note, Under, Empty, Digits, Stone, Tag |
| Embedded pages and device surfaces | Embed, Sandbox, Preview, Screen, ScreenPage, ScreenClock, ScreenNote, ScreenField, Qr |
