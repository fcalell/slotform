# Slotform component review

**Design proposal complete for the current web inventory. Redesign verification remains open.** Start with [the proposed visual system](visual-direction.md) and [the component and state matrix](visual-coverage.md). Each component links to the proposed treatment, the source evidence and the interaction that could disprove it. The [framework review](../../roadmaps/redesign.md) distinguishes approved requirements, proposals and delivery.

| Area | Source and behavior | Individual treatments |
| --- | --- | --- |
| Actions | [Shared command and recovery](controls-review.md#actions) | [Buttons, bars, toolbar, menu and confirmation](visual-controls.md#button) |
| Fields and selection | [Form derivation](controls-review.md#fields-and-selection) | [Form, fields, editors, pickers and conditions](visual-controls.md#form) |
| Information and feedback | [Control states](controls-review.md#information-and-feedback) | [Words, symbols, messages and recovery](visual-feedback.md) |
| Collections and layout | [Reading and movement](layout-review.md#reading-a-collection) | [Rows, grids, progress and measures](visual-collections.md) |
| Navigation and overlays | [Host behavior](layout-review.md#navigation-and-overlays) | [Places and layers](visual-navigation.md) |
| Content and media | [Evidence and media](content-review.md#evidence-and-media) | [Reading, inspection and playback](visual-content.md#prose) |
| Conversation and workflows | [Delivery](content-review.md#conversation) and [editing](content-review.md#canvas-and-workflow-editing) | [Messages, composition and graphs](visual-content.md#message) |

The [foundations and action direction](../../design/actions.md), including [adaptive presentation](../../design/actions.md#adaptive-presentation), and [operations](../../design/operations.md) are agreed here. Partial local action changes are not a redesign release. Apply the [data boundary](data-review.md) and [platform investigation](platform-review.md) across the roster.

## Actions

- [ ] Render a button, local search and confirmation without a data plugin. [Check real bindings separately](data-review.md#bind-once-observe-the-same-answer), including a failed dependency and no artificial delay of data.
- [ ] Verify the [source trace](controls-review.md#follow-the-same-mutation-through-different-controls) of a standalone command and a form using the same [mutation contract](../../design/operations.md#data-access). Compare validation, structured errors, confirmation and retry with direct execution and the CLI and MCP adapters.

The following checks are inherited action exercises, not passes for the new visual direction.

- [x] Button, including links, icon buttons and inline actions
- [x] ActionBar
- [x] Toolbar
- [x] Menu and overflow
- [x] Confirmation, blocked reasons, pending actions, failures and retries across hosts. See [agreed recovery policy](../../design/actions.md#confirmation-and-recovery).

### Exercised on `rd/f7`

Stories in Chromium at 320 and 1920 px, dark, through the query binding with the operation's outcome thrown by the mutation (`apps/showcase/src/roster/examples/action-bar.tsx` `outcomes` and `keyed`, `gate.tsx` `confirmation`): a sent act's refusal reads the server's sentence with no Retry; a lost reply, an applied result and a decision each read their own line with no Retry; a failure before the handler offers Retry, which sends again and clears the line; a local callback's rejection offers no Retry. Reordering a bar while Save pends keeps Save busy and Later not, in the new reading order. With no presenter mounted, a confirmed act runs nothing and says why. Under a Gate, a taken confirmation sends the reviewed terms, and terms that change while it is open withdraw it and nothing is sent. Exercised on `rd/f7`, second pass. Plays read Chromium's accessibility tree and press real keys through the story runner (`loaded.host`, `@slotform/screens/host`). A blocked link is checked in `Text`, in a `Banner` and in a composer's notice (`text.tsx`, `banner.tsx` and `thread.tsx` `blocked-link`) at 320, 768 and 1920 px. The tree holds no link by that name, only a disabled button, and the canvas has no `a[href]`. Tab reaches the control, and Enter or a click shows the reason as text while the location stays put. Touch and the context menu have no destination to follow because no `href` is rendered, which is source review rather than a gesture test. Repeated failure toasts are checked in `toast.tsx` `repeated-failures` at 320 px and one wider width. The same act failing twice keeps one toast and one Retry, and a second act adds its own. Retry in that second toast sends again, and its toast leaves on success while the first stays. Not exercised: toolbar and Pane head folding by purpose, overflow folding while pending, a confirmation over a sheet, fields, pickers moving between popover and sheet, secret input, `Rules`, switches, sliders and radios.

### Engineering findings

**Pre-change evidence.** The table below describes the baseline, not the current checkout. Open means the migration and verification are still owed. Reproduced means observed with Slotform controls in Chromium using local sample actions. Source means confirmed by tracing code. Severity and resolutions are proposals. Close each finding only after verifying the affected path.

Local implementation checkpoint: inline commands now forward destructive intent and render counts at `plugins/react-ui/src/ui/components/button/index.tsx:205` and line 218. Missing confirmation now prevents execution but still needs a visible explanation. Opaque callback retries were removed. The pending bar disables sibling navigation, selection controls and overflow. Blocked menu links lose their destinations. Stacking follows DOM order. Text supplies inline placement and blocked inline actions show the reason. Chromium exposed the blocked icon as disabled. Recheck the full matrix after the contract migration.

| Finding | Evidence | Severity | Proposed resolution | Delivery |
| --- | --- | --- | --- | --- |
| Plain links accept an icon but omit it. Styled links turn inline fit into a full button. Inline commands drop their icon and count. | Reproduced | Medium | Accept only combinations the presentation can honour. | Open |
| Inline commands omit destructive intent from confirmation. | Source | High | Pass the same action through every presentation. | Open |
| Reordering actions changes submission, emphasis, draft handling and overflow. | Source | High | Express responsibility separately from order. | Built on `rd/f7` (source): a bar's acts are keyed, `primary` marks the filled act and a form's submit is keyed `submit` and primary; order is reading order only. Unverified in a browser. |
| A button accepts both a sheet and a callback. Only the sheet opens. | Source | High | Reuse the mutually exclusive action model. | Built on `rd/f7` (source): `onAct`, `send` and `sheet` are mutually exclusive in the types. |
| A sibling link still navigates while Save runs. | Reproduced | High | Coordinate navigation with pending work without losing native link behaviour. | Open |
| An overflow action runs while Save is busy. | Reproduced | High | Have the menu participate in the group's pending state. | Built on `rd/f7` (source): the overflow menu shares its bar's attempt by key. |
| Select all changes the selection during Save. | Reproduced | High | Keep the affected selection stable during execution. | Open |
| Stacked actions display Save first but Tab reaches Discard first. | Reproduced | Medium | Align visual and keyboard order at every width. | Open |
| Reordering transfers the busy indicator from Save to Later. | Reproduced | Medium | Track the running action by stable identity. | Built on `rd/f7` (source): pending, failure and Retry follow the act's key. |
| Without a confirmation subscriber, a standalone inline action ran immediately despite requiring confirmation. | Reproduced | High | Do not run. Explain why confirmation is unavailable. | Built on `rd/f7` (source): `ask` answers `unshown` with no presenter; nothing runs and the host says why (`words.confirmUnshown`). |
| With Shell, Retry ran the confirmed inline action again without a new prompt. Repeated failure left multiple Retry controls. Skipping confirmation is documented behaviour. | Reproduced | High | Return to the current action for consequential work. Keep one recovery path per operation. | Built on `rd/f7` (source): Retry asks the act's confirmation again and stands only while the act is unchanged and unblocked; a repeated failure of one act replaces its toast in place, keeping one Retry. Each other act keeps its own toast, and the toast leaves when its act succeeds (exercised, `toast.tsx` `repeated-failures`). |
| Retry eligibility uses the error category, not whether repeating the operation is safe. | Source | High | Separate transient errors from permission to repeat work. **Contract shipped on `rd/f2`:** a mutation declares `repeatable`, and an outcome of unknown or applied is never a reason to submit again; the action's retry binding to it is not built. | Built on `rd/f7` (source): an act's `send` reads the outcome; Retry only for `failed` (sent), a `limited` refusal, or `unknown` on a `repeatable` mutation; a callback is never retried. |
| Hosts interpret execution and presentation independently. | Source review | Medium | Share execution semantics while preserving native controls. | Partly built on `rd/f7`: bar, menu, sheet, form bar and standalone button share `useAct` (send, outcome, confirmation ownership by key and terms). Toolbar folding, inline links and fields are open. |
| A standalone blocked icon button does not expose its disabled state in Chromium's accessibility tree. | Reproduced | High | Expose the effective disabled state even without a host. | Open |
| Standalone blocked inline and icon actions do not show the supplied reason on click. The labelled button does. | Reproduced | Medium | Provide a shared, accessible explanation when no host supplies one. | Open |
| Overflow shows a blocked link's reason but still follows it on Enter and tap. Blocked commands correctly stay inert. | Reproduced | High | Resolve availability before rendering either menu. A blocked destination must not have a live link. | Partly built on `rd/f7`: links in `Text`, a `Banner` and a composer's notice are exercised and have no destination once blocked (`Button` link forms take `blocked`). The menu path is not rechecked. |
| Toolbar filter folding depends on touch and filter count. Stead's lead and repository pickers are children outside that calculation. | Source review | Medium | Distinguish scope selectors from optional filters and evaluate space in the actual container. | Built on `rd/f8` (source, verification deferred): a Toolbar's `scopes` are picks with a value always chosen, drawn after the tabs at every width (a line of their own when narrow), never folded into Filters nor drawn as a chip; Stead's lead and repo pickers are scopes. Play `toolbar` `scoped` written, not run. |

Reviewed the showcase toolbars and selection bar overflow on desktop and emulated touch. Preserve visible reasons, destructive actions grouped last, Escape returning focus to More, and native anchors for available destinations. See [Adaptive toolbars](../../design/actions.md#adaptive-toolbars) for the agreed direction.

Standalone text and icon anchors kept their accessible names and followed local destinations on Enter and tap. The icon command kept focus, exposed busy state and ran once across repeated presses. Stead uses both styled and plain links in the run view. The Links study compares label visibility, not execution.

In Chromium, the hosted confirmation initially focused Cancel. A rejected sheet submit stayed open with an inline failure. A rejected form mutation preserved the edited title and showed an inline failure. These were local callback exercises, not end-to-end submissions. Preserve these behaviours.

## Per-control verification

These are checks of the running redesign. Require both a control's own state changes and its real host composition. For each applicable entry in the [matrix](visual-coverage.md), exercise [adaptive presentation](../../design/actions.md#adaptive-presentation) in both directions during use under the [review conditions](visual-direction.md#review-in-context). Record the host, transition and observed continuity. For a part that needs no layout change, show that it remains usable in its parent. A static pair of frames does not prove continuity. For actions repeat the whole baseline above after migration.

- [ ] Button, links, ActionBar, Toolbar, Menu, overflow, confirmation, refusal and recovery across hosts.

### Exercised on `rd/f8`

**Built (source):** density follows the primary pointer alone and no arrangement follows it. Shell (sidebar or drawer), Table (grid or list), Section head (truncated or wrapping title), Diff (one or two gutters) and Dock (one or two bars) measure their own width against the split floor (`tablet`); a Sheet is raised or a card by the viewport and draws both with one Base UI Drawer, so a crossing does not remount its contents; Banner stacks by its own width, a docked sheet by its Pane's, toasts and Gate by the viewport; Row uses its container path at every pointer. The composer keeps one arrangement, Enter breaks the line, Ctrl+Enter or Command+Enter sends through the same act as Send (`aria-keyshortcuts`, a visible shortcut that leaves first when the box narrows). `lib/media` is no longer exported; Stead's four device branches and the showcase Home's composer branch are gone.

**Built (source), second round:** a Table keeps the record the viewer reads, by id, at the same offset when its own width crosses the floor (`lib/subject.ts`; every Section row marks its record with `data-row`, as grid cells already did). The story runner takes 390 as well as 320, 768 and 1920, a play sets the viewport's height (`host.size`) as well as its width (`host.width`, F7), and each story is shot at its asked width. The Icon atom loads each Lucide glyph on demand by name and caches it, instead of bundling the whole set.

**Exercised at 390 px, dark** (stories in Chromium; the 768 and 1920 reruns are owed, see the report): `sheet` `invite` `focus`: with the Sheet open and its Email field edited and focused, the viewport crosses 768 to 1920 and back twice; the same dialog and field stay, with focus, caret, value and no sideways scroll, the box raised below the floor and a card above it, and Escape then asks "Discard your edit?". `table` `fit` reads at the region floor, not a guessed viewport width; its play, at 1920, scrolls row 31 of a 48-row sorted roster to the top, narrows and widens, and checks that the same record stays within 2 px of its offset.

**Exercised in round one** (stories in Chromium at 320 and 1920 px, dark and light; the 768 floor crossed in place by narrowing the region): `shell` `fit`: the sidebar stands with the density pinned to touch at the same size, then narrowing the region to 360 px and back twice swaps sidebar and drawer while the page node stays the same and the page never scrolls sideways. `table` `fit`: a sorted grid with one ticked row narrows to the list and widens back with the same sort direction, one tick and the same ticked row. `thread` `composer`: Enter adds a line, a composing Ctrl+Enter sends nothing, four crossings keep the same text area, focus, caret and draft, and Ctrl+Enter pressed twice while the send is pending sends once.

**Not exercised:** screen reader output (the runner's `host.ax()` now reads Chromium's tree), forced colors, zoom and a real coarse pointer; reduced motion is the runner's constant (every page is emulated with `prefers-reduced-motion: reduce`), so motion at full is not exercised (a play can now ask for it, and for forced colors, through `host.media`; no play does yet); short landscape and a turn of the device (`host.size` exists, no play uses it yet); a chart's selected reading after a crossing; reading position in a windowed grid (a record outside the window is not drawn to measure); Back restoring a list's filter and originating row after a Pane narrows; the adaptive inspector (built on `rd/f8`: a `fill` Pane's `sheet` docks beside the workspace while the Panes hold a `region-min` column for the workspace and one for each docked column, a neighbouring Pane yielding down to its own `region-min` (the docked Pane takes that minimum width; `region-min` holds a Pane's width only while the place shows two Panes side by side, so a Pane folded alone into a narrow place is never wider than the place), and is the modal Sheet otherwise, its task held above both (S11: replaces the `desktop` floor on the Pane, which a record Pane beside its place's Pane never reached at 1920; observed on the Stead fixture: the Studio conversation and a connection inspector dock at 1920, 418 px beside an 836 px record Pane, and are the modal Sheet at 320, the conversation draft kept across both crossings); the `Sheet inspector focus` crossing play is written and typechecked, not yet observed passing); nested layers.

**F8 on `rd/f8`, fifth pass (built, verification deferred):** a place's Pane keeps the row a record was opened from (`lib/origin.ts`): when the Pane, hidden while the record stood alone, is shown again, that row, by record id, returns to its offset and takes focus if focus left with the record; filters and search persist because the hidden Pane stays mounted. A windowed `BarChart` keeps its selected bar mounted (`keep`) and in view across a resize (`lib/chosen-kept.ts`). Plays written, not run: `bar-chart` `quarterRead` `selected` (the selected day of 90 stays in view over four crossings); `sheet` `invite` `active` (a Role picker open over the edited Invite sheet through a turn 390x844 to 844x390, forced colors, 400% zoom as 480x270 and motion at full: the nested layer keeps focus, the email draft stays, one dialog named Invite members in the accessibility tree, no sideways scroll; Escape closes the picker alone and returns focus to Role, and Send invite is reachable above the bottom edge). Back restoring the filter and originating row needs a routed host (roster stories have no router), so it is checked on the showcase app; see the F8 report.

**S9 on `rd/s9` (built, verification deferred):** `MessageInput` takes `place`/`onPlace` (`TextPlace`: caret and selection offsets, the text's scroll, focus, reported as it unmounts so a caret an input method, a paste or a script moved counts), so a composer that unmounts with its draft kept mounts again at the same caret, selection and scroll, taking focus back only when it held it and nothing else holds it. A `Thread` takes `reading`/`onReading` (`ThreadReading`: `"latest"` or the first message in view by key and its offset), so a log that unmounts mounts again with that message at the same height, windowed or not (the window opens at the message's index, then by the offset), and at the latest when it was there or the message is gone (`thread` `returning` `active`, play written, not run).

**Controls moved to space (F7, `rd/f7` third pass, built):** Menu, Picker and the Filters act open a sheet where the viewport is narrower than `tablet` (`useRaised`) and a popover elsewhere, and an open list stays open across a crossing (a searching Picker keeps its query, its highlighted option and focus. Its Combobox is always inline, with one held list element (search and options) that moves between a Base UI Popover where the viewport is wide and the sheet where it is narrow. The input drops focus while the element moves, an owner-accepted cost, and the opening presentation focuses it again. The next arrow then moves from the kept highlight. Base UI 1.9 has no controlled highlight and resets it whenever the list's floating element changes, so one Combobox popup per presentation could not keep it); Toolbar folds filters by its own width (`useFits`) and count; Rules stack by their list's width alone (`rules-stacked`), one arrangement at every pointer; the form field stacks by its page's width (`definitions-stacked`), and a modal sheet is a page container; the action bar's pending row stacks by its own width (`@max-list/banner`), as a Banner does.

**Rules terms and errors (F7, `rd/f8`, built, verification deferred):** a rule's value term may be a switch (`on`), a slider (`amount`) or a radio group of a few choices (`choice`) beside the picks; a rule carries its own `error`, drawn under its row and read as the description of the row's group, so a stacked row keeps its error, its operator and its Remove. Plays `rules` `teamRolesInvalid` `error` and `routing` `rest` are written, not run.

**F7 plays written on `rd/f8`, not run (verification deferred):** `form` `connect` `error`: a repository picked under one provider clears when the provider changes, a failed submit focuses the repository field and marks it invalid, the typed secret stays masked and appears in neither the page text nor the accessibility tree, and the nearby rename form keeps its edit. `action-bar` `crossing` `pending`: Tab walks Later, Discard, Save in reading order, Enter starts Save, and four crossings keep one busy act, its focus and the order; a second Enter starts nothing. `pane` `folding` `pending`: the More menu opens from the keyboard, ArrowDown moves, Escape returns focus to More; a pending Refresh stands busy as a glyph where the bar is wide and busies More where it folds, with Redeploy waiting and drawn once.

**Roster reconciliation (F8, `rd/f8`, counted from source):** the inventory's 47 component directories, 20 atoms and 35 web entries still hold, with one recount.
- 47 directories under `plugins/react-ui/src/ui/components`: 34 exported (`package.json` `./components/*`) and 13 internal, each with its host: avatar (atom row, picker, shell), chip (message, picker, toolbar), count (canvas, item header, section), file row (section), form field (form, input, the pickers, sheet, slider, switch), item header (pane), menu (action bar, pane, row, section), message and message input (thread), missing (`lib`, every frame), row (message, section, table), step count (gate), toast (shell). Toast is also a roster entry; the inventory counted it through its library, hence 12 internal plus Toast.
- Atoms: 19 `.tsx` files under `atoms` (12 directories and `turn.tsx`). The inventory's 20th was `atoms/row/lock.tsx` (`LockMark`, the inert lock glyph in a table's column head), removed with in-cell editing in 29a9ada1; a locked row keeps its reason as a badge (`LockBadge`), so nothing it drew is left without a host.
- 35 web entries in `packages/ui-core/src/roster.ts` (5 atom, 8 layout, 7 shared, 15 content), each with a roster example file. Dock (`dock.tsx`: `recording` rest and a track that fails to load, `noted` with a play that types and moves the caret in a field while the dock stands, then takes Space once focus leaves it), Waveform (`waveform.tsx`: `recording` rest and a keyboard seek play, `bar` at the control height) and Canvas (`canvas.tsx`: `pipeline` rest, loading, empty and a failed read, `editing` with a play that moves a node by Shift+Arrow and chooses it by Enter, the chosen node read as `aria-current`) were added on `rd/f8`; their plays are written, not yet run. Canvas also stands in the showcase app (`_app/flow.tsx`).

**Built (source), F8 on `rd/f8`, verification deferred:** a sheet keeps the field and caret the viewer is in over its whole body (`data-task`), its parts as well as its form, so an inspector edited through its parts (Stead's Studio step editor, now the canvas Pane's `sheet`) brings the field back across a crossing; the parts themselves draw in one presentation at a time, so the route holds their draft (the Pane guide says so). A BarChart is read as a table in the plot's place (caption the `label`, one row per bar with its exact figure and unit, its parts, "so far" on a partial bar, the selected bar as current), so no value needs a hover. A missing reading is not zero: `bar.value` may be `null` (ui-core's `Bar`, `chartScale`, `levelScale` and `chartHead` take `number | null`), its region draws an empty dashed frame, its row reads "no reading", and the head's total and spans leave it out (`bar-chart` `missingReading` `rest` and `selected`, plays written). Stead's Home lead reports an hour its sensor was unavailable as `null` and its view keeps that hour as a gap. Back restoring a list's filter and originating row has a router-backed host: a screen story carries a play from the app's `src/app/plays.ts` (`definePlays`, `@slotform/screens/plays`), run in the app's own router. The showcase's play on `/_app/deploys/` (data) types a search, opens the second matching deploy at 1920, narrows to 390, presses Back and expects the same search, the same rows and focus on the originating row (written, not run). A roster example could not host it: TanStack registers one router per TypeScript program (`Register`), so a second, code-built tree in the showcase's program types its routes' `useMatch` against the registered tree, and `createRootRoute`/`createRoute` stop being `AnyRoute`. The same file type-checks with no registered router. The deploy list's search now filters its rows (message, branch, commit). A bulk act is bound to its reviewed membership and destination, not its count: a chosen bar takes `members` and binds each act's terms to them, and an act's `subject` carries a callback's destination, so a confirmation open while a row is swapped at the same count, or the destination changes, is withdrawn (`action-bar` `chosenSwap` `active`, hosted in a Gate for its confirmation presenter; play written). A bulk act that completes in part names its members: the chosen bar's `report` reads `{ applied, untouched, unknown }` from what the act resolved with, and its line names the members done, left as they were and unknown, with no Retry and without the act's `done` toast (`action-bar` `chosenPartly` `error`, the primary act and a folded one; play written, not run). Each live region has a play that a transition is announced once: the showcase's `listen()` records what every live region (`aria-live`, `status`, `alert`, `log`, `alertdialog`, less `aria-hidden` and nested regions; a log by what it adds) says, and `heardOnce` expects one hearing. The plays are Banner `settling` (running to done) and `deploying` `pending` (its countdown says nothing for 2.5 s, the running Spinner included), the three toast examples, the pending bar (`action-bar` `rollingBack`), the action bar's failure line (`refused` `error`) and its count (`chosenSwap`, not re-announced at an equal count), Thread `replying` (the log says the new reply once) and the code input's check (`input` `code` `pending`). All are written, not run.

**Built, F5 on `rd/f5` (server side of the bulk binding):** a query selection carries the membership it was reviewed against: a window answer has `membership`, a digest of every matching id, a `Picked` over the query and `Selector` carry it, and a page answered with another membership restarts the read, so a row swapped at the same total is seen while paging. The `Table` hands a held pick back with the current membership, which withdraws a confirmation bound to it. At execution `chosen` (`@slotform/api/lib/chosen`, replacing `chosenWhere`) acts only on the reviewed rows within the caller's reach: an `{ ids }` member out of reach is untouched, and a query whose rows changed in any way, at any count, is refused with "The selection changed since it was reviewed. Review it again." `eachMember` reports applied, untouched and unknown per member and stops at the first failure that is not a refusal. The showcase's Delete all previews acts on an in-memory store and reports each preview. Exercised in Node on SQLite and on the showcase store (equal-count swap refused, removed member untouched, failure partway reported per member); the browser paths (rebase, withdrawn confirmation, restart on a changed page) are built, verification deferred.

- Custom artifacts (Stead S10, `rd/s10`, built, verification deferred): no component or slot was added. Stead draws an isolated artifact as its own sandboxed `iframe` whose document a raw worker route under the api prefix serves from `src/worker/middleware.context.ts` (`plugins/api/guide/middleware.md`), with the artifact's policy and `sandbox` as response headers; the node server and a Cloudflare worker reach it through the api prefix they already forward.
- Additions since the inventory: Toolbar `scopes`; Rules `on`, `amount`, `choice` terms and a rule `error`; the adaptive inspector (Pane `sheet` over `fill`); a Pane `aside` over `fill` (S11 on `rd/s11`, built, not run): a companion such as a conversation, docked beside the workspace before the `sheet` while the Pane holds two `region-min` columns and the modal Sheet otherwise, opened and closed apart from the `sheet`; a sheet, docked or modal, returns focus as it closes to the control it was opened from, or to the control standing in its place (the same id, else `data-focus`, else name, since a generated id changes when the control is drawn again) (S11; observed: Escape in the docked conversation returns focus to the Conversation act, also after a 1920 to 320 to 1920 crossing); `host.size` and `host.media` in the runner; a BarChart's `null` reading; screen plays (`@slotform/screens/plays`); a chosen bar's `members` and an act's `subject`; a Sheet's `edited`, for a task edited outside a `form` such as an inspector's draft held by its page, which asks "Discard your edit?" on Escape, a press outside, the close act or Cancel, docked or modal alike, while its submit closes without asking (S11).
- Stead's first chosen-bar caller (S8): a lead view section that starts a workflow per row draws its Section rows with a leading `check` tick and docks `ActionBar` `chosen` (with `members`, `onAll` and `report`) at the Pane's foot, sending one repeatable mutation; it uses no `Table`, since the rows keep the section's own row shape. Built, verification deferred.

### Fields and selection

- [ ] Input
- [ ] Form
- [ ] Compare automatic, configured and dedicated input and result rendering against the [same contract](../../design/operations.md#schema-driven-experiences). Check dependent resource choices and application-defined renderers.
- [ ] Form field
- [ ] Slider
- [ ] Switch
- [ ] Picker
- [ ] PickerList
- [ ] PickerSegments
- [ ] Checkbox and radio selection inside their hosts

### Information and feedback

- [ ] Text
- [ ] Icon
- [ ] Avatar
- [ ] Chip
- [ ] Count
- [ ] Status
- [ ] Spinner
- [ ] Banner
- [ ] Toast
- [ ] Missing content
- [ ] Loading, empty, stale and error states across hosts

### Collections and layout

- [ ] Section
- [ ] Row
- [ ] File row
- [ ] Item header
- [ ] Table
- [ ] Card
- [ ] Columns
- [ ] Rules
- [ ] Stages
- [ ] Step count
- [ ] Stats
- [ ] BarChart
- [ ] Drag, drop, reordering and Turn disclosure and sort glyphs

### Navigation and overlays

- [ ] Shell, including sidebar and mobile navigation
- [ ] Pane, including tabs and pane actions
- [ ] Gate
- [ ] Sheet, including a live inspector moving between its dock and the standard drawer without losing edits or submitting twice.
- [ ] Dialogs, popovers, tooltips and focus restoration

### Content and media

- [ ] Prose
- [ ] Code
- [ ] Diff
- [ ] Image
- [ ] Gallery
- [ ] QrCode
- [ ] Dock
- [ ] Waveform

### Conversation and workflows

- [ ] Thread
- [ ] Message
- [ ] Message input and attachments, including [message composition](../../design/actions.md#message-composition) during input method composition and a change of keyboard.
- [ ] Canvas. **Built (source), S11 on `rd/s11`, verification deferred:** with `onSelect` every edge is a button, at its label or, unlabelled, at a dot at its middle, named by its label or by the nodes it links; the chosen edge is `aria-current`, Escape and a press on the ground clear it, and keyboard focus centres it. Below the text floor an edge's button stays in the tab order, unseen at rest; focused or chosen, it is drawn at its own size above the glyphs (exempt from the floor, the zoom unchanged), so Focus Visible holds at any zoom and an edge inspector opens by keyboard at 320. A sheet takes `tabs` (an inspector's views of one subject): a tab list under the title, docked and modal alike, outside the scrolling body, a flagged tab marked by a failed dot named by its reason; the consumer draws the chosen tab's parts. Owed: a `canvas` play that tabs to an edge and chooses it by Enter, and a `sheet` play that switches tabs across a crossing.

## Final coverage

- [x] Reconcile the existing component tree, atom files, roster, exports, example labels and both applications' import paths in the [matrix](visual-coverage.md).
- [x] Compare inherited screens and the original studies to the new direction. Give every component and embedded part a treatment and acceptance case.
- [ ] Verify missing states, integrated screens and isolated consumers in the [review conditions](visual-direction.md#review-in-context). Require separate evidence for keyboard, screen reader, touch, theme, reflow, motion and real devices. Repeat after any change of host.
- [ ] Compare the released consumer against the linked one. Do not equate example presence, source review or a settled capture with acceptance.

### Visual evidence

See Stead’s consumer study in its `docs/discovery/redesign/slotform-review.md` for the Now, Work and Conversation captures. The following sign-in example belongs to the showcase.

| Observed | Design recommendation | Engineering trace |
| --- | --- | --- |
| Sign-in shows equally prominent Continue and Use a passkey buttons. The latter only reports that the feature is not configured in the showcase. | Assign hierarchy across the whole screen. A form and a separate action group should not each promote their own primary action automatically. | `apps/showcase/src/app/routes/sign-in.tsx:59` and `components/gate/index.tsx:143` render separate hosts. This is a showcase example, not a failed Stead sign-in. |
