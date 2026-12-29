# Interaction migration: release checks

UI SDK React and Core are the only interaction foundation, both pinned to `0.1.0-beta.26`. They are beta packages. Keep [the behavior comparisons](findings.md#interaction-foundation) in scope when updating them. Do not mix popup systems. The deciding evidence is the behavior of nested controls, not a bundle saving.

## Consumer boundary

The [breaking change](../../../.changeset/react-ui-interactions.md) removes the raw Base UI manager. The supported posting and dismissal API is unchanged. No external manager import was found in Showcase or Slipped. Consumers building a private distribution must include both SDK packages, not Base UI and its transitive dependencies. Slipped’s domain kit builds a template importing every React UI component.

Pausing notice display must not extend a server deadline. Slipped’s fallback deletion, reminder and media notices replace an expired Undo offer with the same sentence and check the deadline again when invoked. A hidden failure can postpone the sentence, not the server action.

## Integration evidence

Chrome, real controls with disposable data:

- The sealed renderer and Sandbox transport grew and shrank for the nested Filters picker, Writer and a tall modal at 320 and 1920 px. The narrow picker expanded its frame from 238 to 560 px. Each Escape restored one trigger and the original height returned. Remote results grew from 2 to 80 without clipping the panel. IME Escape did not escape the frame.
- Locked rows could be highlighted without closing or selecting. A subsequent eligible choice committed. Hiding a menu trigger closed it. Dialog focused Cancel and returned focus on Escape. Keyboard focus opened a standalone tip.
- Hidden news survived beyond its timeout. Expanding 24 failures left their actions available. Checked same-ID replacement, final removal, retry, focus, pauses, announcement DOM, reduced motion and simulated swipe.
- Exercised reorder moves and cancellation, canvas pan and zoom, schedule moves, focus-only segments, chart focus, folded dates, password whitespace, code paste, file reselection and mixed clipboard input. Pointer simulation is not device verification.

### Nested pickers and overlapping saves

In Chrome, choosing Color inside [Filters](../../../plugins/react-ui/src/ui/components/filters/index.tsx) kept the parent open. Successive Escapes returned focus to Color, then Filters. Pressing an outside control closed both layers, activated it once and left focus there.

Single-select Pick kept the newer choice when an earlier save failed, then restored the original when the newer save failed. [Multiple choices](../../../plugins/react-ui/src/ui/components/pick/index.tsx#L50) now [hold each ID independently](../../../packages/ui-core/src/react/acts.ts#L556). Rejecting A rolled back A while B stayed pending, even after filtering and reordering. A’s Retry still worked after B succeeded. Pressing a pending option again kept the query and sent nothing. Its busy and disabled states cleared on completion.

Slipped’s `AttachButton` ran with the real [QueryProvider](../../../plugins/query/src/tanstack-query.tsx), controlled responses and no live files. Older results did not displace a newer search. Selection changes and a removed highlight followed the current results. [Pick](../../../plugins/react-ui/src/ui/components/pick/index.tsx#L115) showed the supplied loading and failure messages, then “No results” only for a successful empty search.

Slipped’s mail writer owns pending attachments across popup closure. With simulated ports, reopening showed the attaching reason and repeated Enter sent no duplicate. Chrome checks covered reverse completion, mixed success and failure, retry, the last free slot, blocked sending, stale callbacks, removing uploads at both stages and saves after leaving. Saved-file and device-upload completions both survived failed draft deletion. Neither returned after successful deletion.

### Slipped selection writes

The [row API](../../../plugins/react-ui/src/ui/components/pick/index.tsx#L327) is now `SelectRow` and `SelectRowMulti`. Use `onPick(id, selected)` for independent saves and `onChange(values)` for a whole replacement. These checks used disposable data, not live accounts. Slipped paths are relative to `packages/server/src`.

**Verified with the new controls:**

- In Chrome, with hidden IDs before and after the visible choices, filtered Enter sent only `(Zeta, false)`, then `(Beta, true)`. A repeat press on pending Beta was disabled and kept the query. Beta succeeded and only Zeta rolled back. For an eligible error, Retry after popup closure sent `(Zeta, false)` and kept Beta and both hidden IDs. In replacement mode, [additions followed option order](../../../plugins/react-ui/src/ui/components/pick/index.tsx#L265) and both adding and removing retained hidden IDs.
- In controlled Slipped calls, A was on only in the left space. “Used in” showed A selected and “Always reach you” did not. Choosing B changed only B. Choosing A changed only the space that differed. Urgency writes left the read-aloud choice untouched (`app/settings/connection.tsx:89`, `app/settings/notifications.tsx:129`, `authority-change.ts:915`).
- Initial reads showed loading or offered retry instead of a partial selection. A failed background refresh kept the previous complete selection. Queued saves re-read each space and kept revision and confirmation checks. A replacement domain was refused. Writes across spaces are not one transaction: after the second space refused, repeating the request skipped the successful space and preserved another capability added meanwhile. This was an explicit repeat, not an automatic retry (`app/settings/revision.ts:40`, `authority-change.ts:1238–1247`).
- Overlapping mutes advanced the settings revision and kept both new choices and a hidden mute (`app/settings/notifications.tsx:236`, `app/settings/revision.ts:26`).
- With controlled replies, switching a domain on and immediately off sent both changes in order. Setup and held-write handling stayed intact. A competing prompt did not replace an unanswered question. A write to a replaced connection was refused (`app/settings/switching.tsx:27–94`, `app/settings/gains.tsx:100–135`, `app/settings/turning.ts:35–40`).
- In Chrome, choosing device spaces B, B, C and removing A sent one change per space. Both successful choices survived reverse completion. Only the failed choice rolled back. A runner could hide its last space and show it again. A missing target prevented a pending grant, and incomplete reads offered Retry (`app/settings/seen.tsx:52–107`).
- In Chrome, program setup kept identically named spaces independent. Renaming preserved selection. A replacement for the only space started unselected. Editing during confirmation invalidated the old approval. Creating the key sent one request with the chosen IDs and no follow-up hides (`app/settings/add-program.tsx:88–137`).
- On disposable PostgreSQL with the app role, row security and simulated projection delivery, key creation waited for a concurrent space creation by the same owner. The new space was excluded at admission. Inherited exclusions held, later spaces remained visible and both direct and group access counted (`device-operations.ts:489–515`).
- Program edits send one ability and require confirmation only for new grants. On the same database, concurrent additions both persisted and a duplicate grant left the revision unchanged. A waiting decision saw the removed ability as hidden. Hidden spaces and expired, disabled or revoked keys blocked calls and discovery (`app/settings/device.tsx:63`, `device-operations.ts:517–546`, `authority.ts:184–205`).
- Controlled reads used only abilities held both at entry and at delivery. Changing mail and house to house and memory returned only house. Removing memory blocked its search but kept shared knowledge available through documents. Replies and replays checked the handoff, target, resource and any required underlying operation. Missing saved input was refused, but a valid omitted optional field was allowed. Waiting for accepted work did not dispatch it again (`operations.ts:1970–2019,2341–2384`, `worker/verb-operations.ts:22–75`).
- In Chrome with simulated confirmation, a second request or a late status reply could not displace a phone prompt. Already confirmed actions proceeded independently. Retry worked once and expired on a newer attempt or target change. Leaving before the phone code arrived withdrew the action (`app/frame/proof.tsx:117–186`).
- Studio now sends `{ assignment, scope, selected }` for one source. In Chrome with delayed replies, choosing Alpha, Beta, then pending Alpha sent two requests. Reverse completion kept both and domain memory. When only Alpha failed, Retry after closing the picker restored Alpha without changing Beta. Remove always sent false. Switching assignments cleared pending controls. Missing or failed previews and null assignments offered retry. Removal stayed available while the source list loaded or failed (`app/studio/reading.tsx:50–83,110–151`).

**Studio contract, verified in source:** `agents.assign` no longer accepts a whole knowledge list, including through the CLI. The assignment lock protects a single scope’s membership or inclusion rule. Undo checks the expected state of that scope before restoring its membership, rule and position. Other scopes, including hidden ones, survive (`agent-context.ts:93–123,299–351,484`). Preview and assignment-based document access both require an active repository. The run’s own repository grant is separate and unchanged (`repos.ts:81`, `agent-context.ts:249`, `knowledge.ts:333`, `documents-reach.ts:89–92`).

### Preventing lost updates

The audit covered 121 references in Settings, Start, Frame and shared clients, another 114 bindings across 65 feature files, and indirect writes through Studio, setup, workers, workflows, the CLI and agents. Those are references, not distinct writes or runtime checks. [Query ordering](../../../plugins/query/src/send.ts) cannot compare two clients. The [record revision](../../../plugins/api/guide/operations.md) guards the data being edited, not the version of the API.

**Independent edits name the change.** A visible list alone cannot identify a removal. Set one member or field against the current locked record. Preserve hidden siblings. For a reorder, compare the observed projection and move only its slots. Keep deliberate whole replacements, such as a scene, tied to the version shown.

**Keep the original comparison through the wait.** [TextRow](../../../plugins/react-ui/src/ui/components/form/index.tsx#L417) supplies the initial text to the callback captured on open. [Order](../../../plugins/react-ui/src/ui/components/order/index.tsx#L74) supplies the previous order alongside the new one. [Pane](../../../plugins/react-ui/src/ui/components/pane/index.tsx#L72) closes a pending removal prompt when its optional `removal.revision` changes. Shared browser settings now store expansion and column visibility by key. [Showcase](../../../apps/showcase/src/worker/routes/projects.ts#L92) compares owner, ID and revision on save and delete. Preview fixtures cannot prove conditional SQL.

| Slipped boundary | What must survive concurrent edits |
| --- | --- |
| Defaults and settings | Effort belongs to the observed model. Default handoff and provider trials cannot restore superseded choices. A reserve belongs to one provider across current and future windows. Hours, limits, addresses and names compare the value first edited, including absence. |
| Connections and devices | Bind approval to the actual holders, tool hashes and per-key state without exposing secret values. A late sign-in cannot replace a newer credential. Room rename leaves listening alone. Stop or removal invalidates an older enable. Wake-word uploads, reviewed TV replacements, alarm acknowledgments and server facts keep separate identities. |
| Domains and authority | Active setup sets one need, choice or start. Initial confirmation covers the staged input and affected package, assignments and audiences. Offers require the named assignment. Approval replay still checks membership. Each inverse in a group checks what its action produced, including explicit permissions or their absence. |
| Packages and Studio | Use the installed receipt for waiting parts and the exact submission for delayed removal. Check what removal drops again at clear. A draft can fork, but another head cannot stand in for the one selected. Pointer revisions alone miss new drafts and changed cascades. A reusable sample number is not an edit token. |
| Repositories and knowledge | Carry the remote address, opening repository revision and attempt through proof and adoption. Detection fills only unconfigured values. Tool repair and generated pages carry the base from before the work, not a read at approval. Autonomy edits preserve unknown mandate kinds. |
| Lists, mail and House | Patch only edited filters, scope and metadata. Send the reviewed draft, advancing only by its own receipts. Guard cleanup, signature, account trials, calendar replacements, preparation and reminders. Keep untouched scene attributes and absent devices. Across servers copy first, remove only the observed source, report partial success and retry only cleanup. |

**Unchanged:** targeted device writes, keyed settings, guarded runner moves, locked sink presets, conditional calendar follow, design approvals and explicit Save mine. Transport, messages, starts and imports are commands. Links and reminder keys intentionally replace one target. Auth patches supplied fields; the audit found no stale editor for whole metadata or roles. Seeds intentionally upsert. New stored shapes use regenerated development baselines, not conversions of existing databases.

**Checks with disposable data:**

- In Chrome, TextRow kept the draft and opening callback while validation stayed live. Pane closed the prompt on target loss or revision change, returned focus and stayed closed when the old revision returned. Successive keyboard moves in Order used the preceding optimistic order. Both tabs reflected independent folder and column choices. Showcase kept text typed during a pending save and used the returned revision on the next save.
- The Showcase handler on in-memory SQLite accepted the first save, refused stale save and delete, and hid the project from another owner.
- In scoped PostgreSQL transactions with a synthetic caller and no projection delivery, concurrent `views.arrange` edits to separate views both survived. Competing placements had one winner. Stale Undo failed and matching Undo succeeded. `providers.model` refused effort for a previous model and preserved effort on reselecting the same model.
- Simulated hooks exercised mail guards and queued filter edits. Studio input schemas rejected unguarded replacements. A simulated activation review detected changed targets, new drafts and changes reversed before activation. These checks did not cover end-to-end admission or third-party calls.
- Repository add and connect handlers used temporary pending files with database, lock, projection and Git calls stubbed. Only matching attempts, addresses and versions proceeded. Delayed approval and cleanup left a replacement attempt intact. A revision change after simulated fetch blocked adoption.

#### Reviewed removals and Undo

Slipped checks the reviewed target under lock, not just when showing a prompt. The database checks below used scoped PostgreSQL operations with synthetic data, not end-to-end admission, live approvals or real accounts. Queue and projection delivery were simulated.

- **Reminders** (`reminders.ts:235,408`): stale Delete and Done failed. A reminder that started waiting needed its occurrence, even at the same revision. Only the matching occurrence succeeded. Domain commands still address a key.
- **Documents and Memory** (`documents-list.ts:181`, `documents-removal.ts:95`, `pages.ts:657`): deleting a filtered series removed the three reviewed members, not a fourth arrival or another domain’s documents. Removing a saved pair spared its newer refresh. A group of 51 definitions including a report was removed and restored. A changed member rolled back removal. An invalid version rolled back Undo. A newer inactive version did not replace the original. Memory and repository pages also restored.
- **Receipts:** competing document or saved-result deletions had one winner. After Delete, Undo and Delete, the first receipt failed for documents, ordinary and composed views, saved results and files. In a simulated multi-group deletion, busy items stayed. A later group failure still left Undo for prior successes until their earliest deadline.
- **Conversations** (`removal.ts:72,179`, `retention.ts:789`): a compacted ancestor, a new turn and a failed request that never reached a model each invalidated deletion. Competing deletions had one winner. Undo restored the chain without reopening its ancestors. Only Continue could displace the named open conversation. When Undo held the lock first, delayed cleanup spared the messages. When cleanup held it first, Undo failed. A forced rollback preserved the original review.
- **Spaces and repositories** (`spaces.ts:356`, `repositories.ts:316`): Chrome kept a space prompt open for changed counts but closed it on rename. Stale proof sent nothing. The database refused a stale name and a stale repository revision. Matching values allowed removal. Space deletion was rolled back before erasure.
- **Repository lists:** in Chrome, [ListRow and TextList](../../../plugins/react-ui/src/ui/components/form/index.tsx#L218) kept typing and focus during a pending replacement but accepted no second addition or removal. Enter kept the draft. Checked rollback, retry and another edit after refresh.

**Limits:** removal and restoration each accepted 5,000 members and rejected 5,001. This includes folded series. An oversized group is refused as a unit, never split or truncated. Where the receipt uses a timestamp rather than a revision, two removals of the same item in the same millisecond can be indistinguishable. The checks used distinct timestamps.

### Layout and touch targets

Chrome review at 320 and 1920 px in light and dark covered seven matched prototype fixtures and 23 additional component states. Visible focus and the narrow one-time-code layout were acceptable. Switch, Checkbox, Slider and Grid search passed simulated hit-area checks.

The approved [FileLine](../../../plugins/react-ui/src/ui/components/files/index.tsx#L32) layout fit at 320, 390 and 1920 px in both modes. At 320 px, Slipped’s “Its server is not connected.” fit with 226 px for the filename. Remove moved from x = 324–368 to 256–300 px. The inset [EditCard](../../../plugins/react-ui/src/ui/components/form/index.tsx#L263) focus ring cleared the note. Both adjacent [Composer thumbnails](../../../plugins/react-ui/src/ui/components/composer/index.tsx#L175) gave Remove its full 44 × 44 px hit area.

The [Pick search row](../../../plugins/react-ui/src/ui/components/pick/index.tsx#L137) is a native label. The input occupied 46 px of the 48 px strip. In Chrome’s 320 px touch emulation, tapping the icon, the padding or the center line 1–9 px from the top focused the input without closing the popup. The earlier tap that reached the opener did not recur in this fixture.

## Effect boundaries

Chrome checks with disposable data showed that a manually closed [edit row](../../../plugins/react-ui/src/ui/components/form/index.tsx) stayed closed across a redraw. The next refusal revealed and focused the field. Changing callbacks did not save a draft early: the latest callback received the selection on unmount, and reopening restored it. Scrolling reported the visible message and offset to the current conversation.

[Notices](../../../plugins/react-ui/src/ui/components/notices/index.tsx) behaved the same in Chrome with passive timers and announcements. Keyboard focus and a modal paused expiry. Closing the modal resumed the remaining time. Rapid replacements announced the final text in the polite region, and dismissing it while paused called only its removal callback. A failure posted behind the modal appeared in the assertive region after it closed. This checks live-region content, not speech. Presence stays separate from gesture binding because the binding changes on exit, before removal.

[Canvas](../../../plugins/react-ui/src/ui/components/canvas/index.tsx) needs to frame the board before paint, but the observer belongs to the mounted surface. In Chrome, 16 samples across resizing, focus changes, keyboard pan and zoom, Show all, hiding and restoring matched the original visible range, vertical offset and zoom to two decimal places. Observer registrations fell from 11 to 1, with one disconnect on unmount. In a separate run, a wheel pan survived 24 width changes while the visible range tracked the new width.

### Visible ranges, frame lifetime and copy feedback

Chrome checks with disposable data:

- [Days](../../../plugins/react-ui/src/ui/components/days/index.tsx) reports the rendered range, not just SDK month changes. It reported the initial week, the next week in the same month, 42 days after expansion and 35 after an external selection. Replacing the callback alone reported nothing.
- [Sandbox](../../../plugins/react-ui/src/ui/components/sandbox/index.tsx) reports the first committed height separately from the connection. Growing from 170 to 300 px did not repeat the draw callback. Failure now releases both intervals, both observers, the message listener and any unused press even when the host keeps the component mounted. A silent frame no longer renews the cooldown after failure. The replacement waited only the remaining time.
- [Copy feedback](../../../plugins/react-ui/src/ui/lib/copy.ts) expires from the latest success. UI SDK has no public clipboard or timer helper. Repeated successes shared one timer and kept “Copied” past the first deadline. Rejected writes reported failure without extending expiry. Synchronous errors also reported failure. Unmount cleared the timer and a late success scheduled none.

### Mounted controls and shortcuts

Chrome checks with disposable data:

- [Composer](../../../plugins/react-ui/src/ui/components/composer/index.tsx) kept the selection, scroll and focus when attachments were enabled or disabled. Removing the parent reported the current field to the latest callback. Reopening after an explicit blur left focus alone. The field ref captures the draft position before removal, when a layout cleanup on the parent would lose the scroll offset. A disabled SDK dropzone still cancelled file drops elsewhere on the page.
- In Composer, Enter inserted a newline. Ctrl+Enter and simulated Meta+Enter each sent once. A held key or pending send did not send twice. The shortcut matched Send’s feedback for empty or blocked messages, uploads and failed files. It stayed unclaimed when Stop, Speak or Done replaced Send.
- Enter inserted a newline in multiline [TextBox](../../../plugins/react-ui/src/ui/components/field/index.tsx) fields, including live ones. A non-live field saved on blur. In [Pane](../../../plugins/react-ui/src/ui/components/pane/index.tsx), Escape discarded a rename. Enter, Tab and clicking away each saved once. Confirm focused Cancel even with earlier buttons. It restored focus to the opener unless another control had taken focus.
- [PickFrom](../../../plugins/react-ui/src/ui/components/pick/index.tsx) focused the new search input or first option when the source menu changed in place. Escape returned to the trigger. [Writer](../../../plugins/react-ui/src/ui/components/writer/index.tsx) focused on request, left focus elsewhere on unrelated redraws and opened the mention list.
- In simulated navigation, Grid, Order, searchable Pick and Writer ignored unrelated modifiers, composition and already cancelled events. Ordinary navigation, Grid Shift+Space, Writer completion with Tab or Enter, Apple Ctrl+N/P and Ctrl+Space to reopen still worked. The browser still activated a Pick option with Shift+Enter when there was no search field.
- [UI SDK shortcuts](https://ui-sdk.dev/docs/core/behaviors/shortcuts) moved focus from a text field to the notice and back. With no notice or an open modal the key stayed unclaimed. Widening the shell dismissed the drawer and narrowing it again did not reopen it.
- The TV page moved by 60% of the visible height for arrows, page keys and repeats. Removing it released the shortcuts and restored normal text sizing. Simulated composition, including key code 229 alone, did not send, pick, dismiss, move focus or scroll.
- [TalkPanel](../../../plugins/react-ui/src/ui/components/talk-panel/index.tsx) kept an older position across a redraw and showed the newest message on a count change. [Stick to bottom](https://ui-sdk.dev/docs/core/behaviors/create-stick-to-bottom) would stop following after scrolling up and follow same-count growth while at the end. [Thread](../../../plugins/react-ui/src/ui/components/thread/index.tsx) also needs a saved key and offset, including when that key arrives late.

Keep the pane’s return-focus check after removal. Earlier cleanup cannot tell whether focus fell back to the document. Reordering needs row positions after rendering, including a refused save. The SDK reorder step covers its own moves, not an external rollback.

### Writer: Enter follows the ranked mentions

UI SDK TriggerMenu does not recompute the initial highlight when the same rows change order. [Writer](../../../plugins/react-ui/src/ui/components/writer/index.tsx) includes first eligible status in each row’s React key. Only the rows gaining or losing that status register again. The SDK still handles navigation and selection.

In Chrome, typing one character at a time then pressing Enter picked Pro over Project planning, Answer over Answers across groups, and Cafe over Café. Backspace from `@pro` restored the original prefix order. Down selected Project planning instead. Locked names never inserted, `@pj` had no matches and Enter inserted a newline. Focus stayed in the field.

### Disclosures and navigation

[Accordion](../../../plugins/react-ui/src/ui/components/accordion/index.tsx) and [Fold](../../../plugins/react-ui/src/ui/components/row/index.tsx) use [Collapsible](https://ui-sdk.dev/docs/react/components/collapsible). Animate the content, not the panel: the SDK finishes the panel’s own animation on initial mount. In Chrome, closing in the same frame as opening left both panels mounted while the content animated. Rendering the panel only while the SDK reports it open removed it immediately.

Trigger and panel dimensions matched at 320 and 1920 px. Only an opening press notified Accordion. Fold scrolled once per reveal, not on redraw. Closing from inside returned focus to the trigger instead of the document. Nested triggers worked independently. Linked and button rows each fired once, and the link followed its destination.

**Keep [Tree](../../../plugins/react-ui/src/ui/components/tree/index.tsx) as navigation.** In Chrome with TanStack Router, five links and a separate expander were in the tab order, also with a controlled Collapsible. [SDK Tree](https://ui-sdk.dev/docs/react/components/tree) offered arrows, typeahead and Enter but only one Tab stop, on the current tree item rather than its link. Simulated Ctrl and Meta clicks stayed available to the browser. Simulated Ctrl+Enter on the tree item did not activate its link.

The saved collapse survived reload. In a separate check, navigating to a hidden child made the SDK request expansion. Its source reveals ancestors when `current` changes and the hierarchy is known. Following every expansion request would overwrite the saved choice.

### Slider: preview and commit are distinct

[Slider](../../../plugins/react-ui/src/ui/components/slider/index.tsx) lets [UI SDK](https://ui-sdk.dev/docs/react/components/slider) own the gesture. The [live label](../../../.changeset/slider.md) follows the preview or held value instead of waiting for a save to release it. Escape and unchanged releases need no write. A browser pointer cancellation can reach the SDK commit callback, so it restores the held value instead of saving.

The controlled SDK comparison in Chrome saved 70 instead of 85 when the last pointer move and release shared a frame. A simulated adjustment through the thumb’s native range changed the label but did not save. The SDK read its value before React applied the preview. The controller now receives outside changes and rollbacks before paint only while idle. Both cases committed the final value once.

Simulated key repeats committed once on release or blur. When two saves failed in order, the first failure left the newer value visible and the second restored the original. Escape after a media-style external update restored the latest value. The Showcase fit 320 and 1920 px, with a 44 px control, 6 px track and 20 px thumb. These checks do not verify device gestures or assistive speech.

### Wave and Trace: native ranges with UI SDK number scales

[Wave](../../../plugins/react-ui/src/ui/components/wave/index.tsx) sought once per keypress in Chrome and kept focus. Arrows moved 1 second in either direction, Shift+arrows 5 seconds and Page Up or Down 30 seconds. Home and End reached 0 and 120.7 seconds. Seeking past either end stopped there, even though the native input reported 120 at the end. Slider still advanced 1, 10 and 10 steps with Right, Shift+Right and Page Up. A controlled SDK slider with a whole-second step emitted 120. The waveform stays unfilled at zero duration.

[Trace](../../../plugins/react-ui/src/ui/components/trace/index.tsx) reads a sample on hover without pressing. At 320 and 1920 px, the line, marker and accessible value matched the original during simulated pointer movement and exit for flat, two-point and varying series. Both ranges retained keyboard focus rings. This checked DOM values, not assistive speech.

### Choice: hold the selection for the whole radio group

Chrome comparison with delayed saves, starting at A. Both alternatives used one [held value](../../../plugins/react-ui/src/ui/lib/act.ts) per group. Cells show the checked option.

| Action | Per-row state | Grouped native radios | [UI SDK RadioGroup](https://ui-sdk.dev/docs/react/components/radio) |
| --- | --- | --- | --- |
| Pick B, then A before B settles, by click or arrow keys | B | A | A |
| Pick B, C, then B before any save settles | C | B | B |
| Pick B, then C. C succeeds while B is pending | B | C | C |
| Pick B, then C. C fails while B is pending | B | B | B |
| Both fail | A | A | A |

The [group](../../../plugins/react-ui/src/ui/components/row/index.tsx) owns pending saves across visual sections. The global store and layout effect are gone. With per-row state, arrowing back moved focus to A but left B checked. Repeating those steps across sections in the migrated component left focus, selection and form value on A. The other form stayed independent. A refused checkbox change also rolled back independently. See the [consumer changes](../../../.changeset/choice-group.md).

**Read-only decisions:** In Chrome, moving from A to B with an arrow key left A in the form for both alternatives. Native controlled radios still called the handler for B. A [read-only SDK group](https://ui-sdk.dev/docs/react/components/radio#read-only) moved focus across sections without firing a change, exposed `aria-readonly`, and kept A selected even on Space. This is why completed decisions use SDK read-only controls instead of no-op callbacks. This checked DOM state, not assistive speech.

**Notification writes:** Slipped replaces the complete set of levels in one mutation. Comparing against the last read lost the second change in Off → Everything → Off. With simulated writes, the migrated channel sent all levels then an empty set. Off during permission did not register a channel. Off during registration sent an empty set once the channel existed. This checked outgoing calls, not live server ordering.

### Tip: one visible tooltip, descriptions on the focused control

[Tip](../../../plugins/react-ui/src/ui/components/tip/index.tsx) leaves switching and dismissal to [UI SDK](https://ui-sdk.dev/docs/react/components/tooltip). Focus and hover show the same text. A trigger inside a link or button cannot receive the surrounding control’s focus event by bubbling. The trigger ref forwards that focus and attaches the SDK description to the control without adding a tab stop or a layout effect.

In Chrome, a link containing short space and server tags had one tab stop and referenced both descriptions. Focus showed only “Server: Phone”. Escape closed it without moving focus. Simulated hover showed “Space: Work” and “Server: Phone” individually. Removing and restoring the server tag removed and restored only its description.

A standalone short tag showed its full tip on focus. A button inside or around a Tip preserved its existing description alongside the added hint. This checked the DOM and visible text, not screen reader speech.

## Bundle cost

Gzip KiB against the unmodified `56343d07` checkout. Route entries are separate minified esbuild browser ESM bundles without splitting, React, React DOM or virtual modules. They are not additive or equivalent to production navigation transfers. Sealed entries use the actual document builder, script and style compressed together.

| Showcase entry | Before | UI SDK | Change |
| --- | ---: | ---: | ---: |
| Home | 337.0 | 339.2 | +2.2 |
| App layout | 343.2 | 350.5 | +7.3 |
| Projects layout | 339.3 | 341.4 | +2.1 |
| Project detail | 338.6 | 348.0 | +9.4 |
| Sign-in | 338.8 | 352.2 | +13.4 |
| Sealed short | 177.1 | 152.5 | -24.6 |
| Sealed tall | 220.9 | 224.9 | +4.0 |

### Slipped production routes

Vite 8.4.5 production JavaScript, gzip KiB. Compared clean Slipped `d236e992a` and Slotform `56343d07` with the migrated worktrees. This includes consumer and generated schema changes, not just the SDK swap. Each row counts the entry and indicated modules with their static imports once, compressing each file separately. Rows overlap. These are asset sizes, not network traces or timings.

| Loaded through | Baseline | Before catalog deferral | Final | Final vs baseline |
| --- | ---: | ---: | ---: | ---: |
| Entry and module preloads | 538.8 | 589.0 | 520.0 | -18.8 |
| App frame (`/$`) | 588.9 | 647.1 | 578.2 | -10.7 |
| Frame and Today | 610.1 | 668.8 | 599.9 | -10.2 |
| Frame and Chat | 661.7 | 720.6 | 651.7 | -10.0 |
| Frame and Add a connection | 598.8 | 670.0 | 601.1 | +2.3 |
| Frame after all registered pages warm | 1,300.4 | 1,398.8 | 1,332.9 | +32.5 |

The initial graph grew from 25 to 36 files. **Raw** attribution estimates are from before catalog deferral, not the final build. Disposable source-map builds matched every emitted JS file after normalizing filename hashes. UI SDK Core and React contributed 264.3 KiB to the entry versus Base UI and Floating UI at 148.4 KiB. TanStack Router with history (67.8 KiB) and Query (37.0 KiB) barely changed. The generated schema accounted for 884.3 KiB of the shared servers chunk.

Only Add a connection, mail server and mail sign-in imported the [shared Form chunk](form.md) (13.5 KiB gzip). It was absent from Today, but Slipped’s `bringRest` started loading all 159 distinct registered page modules after two seconds. Completing that warm-up from Today added 319 files and 733.1 KiB gzip, including Form once.

The preloaded glyphs chunk still registers 258 icons but fell from 92.7 to 23.2 KiB gzip. The [catalog](../../../plugins/react-ui/src/ui/lib/glyphs/set.ts) for 2,204 distinct lazy chunks costs 69.6 KiB gzip only on the first miss, before the shape loads. Even the warm graph excludes it. Deferral alone saved 69.5 KiB in a disposable build. The final entry fell 69.0 KiB including layout and mail changes.

In Chrome, a named icon drew immediately. Two icons and a tag shared one catalog request and one shape request for the same dynamic name. Remounting fetched neither. An unknown name and a forced shape download failure left placeholders without unhandled errors. A [sealed page](../../../plugins/react-ui/src/ui/lib/glyphs/asked.ts) drew its named icon, then received the dynamic shape from the host without bundling the catalog.

In a separate disposable build, omitting `output` and `summary` cut initial JavaScript by 648.7 KiB raw and 46.5 KiB gzip. This estimate predates the [generated client metadata comparison](form.md#distribution). [MCP](../../../plugins/api/src/worker/mcp.ts#L42) and other worker adapters still receive full descriptors.

### Slipped navigation on intent

TanStack Router handles intent through [Follow](../../../plugins/react-ui/src/ui/lib/router.tsx#L36). Slipped’s `/$` loader uses the encoded address to start imports for the destination and its panes without waiting. It neither mounts the pages nor starts their server reads. No timer loads the remaining pages.

The production loader and component share one chunk. Grouping them avoided extra chunks and kept the registry outside the entry. Compared with the [metadata build](form.md#distribution), the entry stayed at 36 files (467.8 KiB gzip), the frame at 54 (526.7 KiB) and direct Today at 68 (548.4 KiB, up 176 gzip bytes). Idle Today previously reached 389 files (1,285.3 KiB) after warm-up. It now avoids 321 files and 736.9 KiB. These are JavaScript dependency graphs, not network measurements.

| Additional imports from Today | Files | Gzip KiB |
| --- | ---: | ---: |
| Settings | 6 | 7.1 |
| Settings → Connections → Add | 16 | 35.4 |
| Chat | 12 | 65.8 |
| Today → Item | 80 | 228.0 |
| Same destination again | 0 | 0 |

The Chrome comparison covered the initial intent loader, before grouping, with real controls, memory history and mocked destination imports and hooks. Hover, focus and touch start preloaded the selected pages. Quick leave or blur cancelled pending intent. A click navigated without waiting for a slow import. Try again recovered a failed import in its pane without reloading. A local memory router using TanStack’s lazy wrappers confirmed that the grouped loader reused pending imports, retried failed preloads and did not block navigation.

An unvisited pane may take longer to open or be unavailable offline. Slipped’s service worker caches requested assets, not API answers. Desktop reads packaged assets locally, so it avoids work rather than network traffic.

## Before release

- Verify [rollback, stale search and repeated attachment requests](#nested-pickers-and-overlapping-saves) with live data. Disposable checks cannot establish third-party behavior or cover arbitrary forwarded operations.
- Confirm [touch targets](#layout-and-touch-targets), touch scrolling, pen movement, autofill, keyboard undo and assistive speech on real devices.
- Run the full release rehearsal on a clean revision. Targeted static and screen-review tarball checks are diagnostics, not release certification.
