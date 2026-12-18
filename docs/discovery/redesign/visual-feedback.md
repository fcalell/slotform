# Information and feedback

**Show what is known, what changed and what the person can do about it.** A fact belongs beside its subject. A problem stays where it can be resolved. Only an incidental acknowledgement can disappear on a timer.

These are proposals under the [shared visual direction](visual-direction.md) and [agreed recovery policy](../../design/actions.md#confirmation-and-recovery). The [earlier review](controls-review.md#information-and-feedback) covers the original findings. The cases below extend the source review, not the record of verified interactions.

**What the examples miss**

| Boundary | Evidence and consequence |
| --- | --- |
| Reaching a state | The paused example sets a cache flag over **existing** data. It does not show a cold disconnected start, interruption during refresh or reconnection. Busy never finishes. Check those transitions in addition to the isolated states. `A/roster/reads.ts:14`, `A/roster/examples/pane.tsx:119`, `A/roster/examples/section.tsx:155`, `A/roster/examples/form.tsx:232`, `A/roster/examples/sheet.tsx:157`. |
| Where the message lives | A Pane keeps the state line in its heading. Table, Diff, BarChart and untitled row Sections put it **inside** the replaceable body. An empty answer retained after a failed refresh can lose its warning. Canvas also bypasses the line when empty and can keep drawing placeholders if an independent edge read fails. `W/lib/read.tsx:185`, `W/components/pane/head.tsx:280`, `W/components/table/index.tsx:292`, `W/components/diff/index.tsx:212`, `W/components/bar-chart/index.tsx:462`, `W/components/section/index.tsx:247`, `W/components/canvas/index.tsx:104`. |
| Who owns recovery | A missing figure in Stats still gets a button named Retry even though the glyph disappears. A meter and a row restrict the button to failure. A compact option can show only an alert mark. Do not equate absence with a retryable failure. `W/components/stats/index.tsx:125`, `W/components/stats/meter.tsx:99`, `W/components/row/index.tsx:589`, `W/lib/read.tsx:89`, `W/lib/read.tsx:241`. |
| What the app knows | Sign-in and Connect call any request error an expired request. Stead setup substitutes To do for an unanswered check. Only a confirmed result warrants either claim. `A/app/routes/sign-in.tsx:22`, `A/app/routes/connect.tsx:27`, `S/app/routes/_now/-components/set-up.tsx:35`. |

Use the Quiet phone study's ordering, not its mint ink or separators. The decision gets a surface, Today gets open lines and aligned times. Neutral Slotform uses dark ink on light ground and pale ink on dark, with stronger contrast for the subject than the time. Stead's Graphite uses the same relationships, rounded geometry, no decorative border and shadow only on overlays. In light mode use deeper semantic marks, in dark lighter ones. Keep words readable on the actual selected, pressed, raised and tinted grounds. Check the same composition without hue or fills.

## text

The paragraph takes either runs throughout or a tree of children. Mixing a strong or code object with an inline button can leave a raw object for React. Ordinary Text can truncate boxed code where Banner wraps it. The Resend example has no real effect. `W/components/text/index.tsx:21`, `W/lib/code.tsx:95`, `W/components/banner/index.tsx:88`, `A/roster/examples/text.tsx:22`.

**One readable sentence.** Set instructions and consequences in body type, hints and provenance in secondary type. Match the baseline and measure of the surrounding form or record. Use semantic emphasis at stronger weight, not a larger size. Keep quoted text in the human face. Use bare technical mono for a literal, never a button-like box. Compose each supported fragment in order, preserving spaces and selection. Break addresses and paths at separators first, then inside a long segment. Keep punctuation with its run, omit separators beside absent facts and isolate mixed-direction values without adding characters to the copy. `C/runs.ts:40`, `W/lib/parts-line.tsx:11`, `W/lib/code.tsx:53`.

**Pressure.** Mix a long domain, quoted name, emphasized address, destination and Resend. Keep the [inline distinctions](visual-controls.md#button) when a line wraps. Move an action below if it needs its own target or explanation. Preserve the target's name, count and focus during a wait. Put a reason below the sentence, not between its words. Compare Verify domain, the actual resend group and Stead's question foot. A necessary restriction is not a faint footnote. `A/app/routes/_app/domains/verify.tsx:29`, `A/app/routes/sign-in.tsx:29`, `S/app/ui/question-sheet.tsx:286`, `W/components/button/index.tsx:210`.

## icon

The icon atom hides its glyph from assistive technology and has separate stroke weights. The change mark uses the heavy one. `W/atoms/icon/index.tsx:25`, `C/tokens.ts:715`, `W/atoms/status/change.tsx:23`.

Keep the Icons study's Lucide family at native stroke. Center the symbol in a fixed optical slot on the first text line. Use the small size beside metadata, ordinary size for utilities and larger size for a prominent control. Let the host supply emphasis, contrast and the whole target, never a heavier stroke, halo or plate behind every icon. Mirror direction of travel, not a check or a play symbol. Keep a decorative symbol silent. If the symbol alone carries information, supply its meaning in words. A control owns the accessible name, including the subject of a repeated verb.

In Flow, Play is a node type, not a second start button. Beside Stead's run controls a Refresh or Stop glyph cannot replace the decision label. Keep a text fallback when an asset fails, without creating an unlabeled target. Check control hover, press, keyboard ring and busy replacement without a width change. `A/app/routes/_app/flow.tsx:17`, `W/components/canvas/node.tsx:523`, `S/app/ui/run-view.tsx:237`.

## avatar

The image element falls back to initials, but a pending picture **selection** can blank a known name's circle and a failed one can remove it. Initials take the first code unit of each word. The switcher hides the redundant image; Deploys gives the author through the leading image. `W/components/avatar/index.tsx:15`, `W/atoms/avatar/base.tsx:28`, `C/format.ts:60`, `W/components/shell/switcher.tsx:86`, `A/app/components/deploys.tsx:90`.

Use a small unringed circle aligned to the leading slot, cropped picture or centered semibold initials on a stable, low-chroma fill. Derive a legible foreground in both modes. Keep the name available while the picture resolves. Use up to two intact initials, one if necessary to fit, then a neutral identity symbol. No status halo, entrance effect or separate tab stop. Show a distinguishing name in text where identity affects a choice.

In Connect and the workspace switcher read each name once. In Deploys preserve the author when the image fails. Change workspaces while a photo loads. Never show the previous identity on the new row. Check compound emoji, combining marks, initials shared by two people and a blank name. No direct Stead avatar example was identified. `A/app/routes/connect.tsx:36`, `A/app/routes/_app/route.tsx:49`, `W/components/picker/body.tsx:333`, `C/roster/avatar.ts:40`.

## chip

The outlined category, soft neutral chip and separate row badge all compete with removable values. The remove target expands with negative margins. Filters can be keyed by translated labels. `C/roster/chip.ts:5`, `W/atoms/chip/base.tsx:18`, `W/atoms/row/badges.tsx:155`, `W/components/toolbar/index.tsx:100`.

**The removable value looks operable.** Use a soft rounded control with the filter name and value, then an explicit close mark. Keep the mark's target inside the allocated space, not over a neighboring value or picker trigger. Hover and press shade that target, keyboard focus rings it. The words identify the value, not another action. Wrap whole units first, then long labels inside. A folded multiple choice shows its count and disclosure, not a removable summary. A static category, file classification or branch label is plain secondary text. An optional family swatch is redundant, never a state or the only distinction.

Key removal by value identity. Name it with the field and value, distinguishing duplicate filenames. After removal focus the next surviving remove target, then the previous, then the initiating field or filter control. During a save hold the value and explain any block. On refusal keep the value and place the reason beside it. Failed option enrichment must not erase a set filter or expose a private raw key.

Check Releases with Stage active and a query, then a multi-pick with a missing choice. Compare Stead's static file categories in review with a removable attachment in the composer. The sample Deploys chips use an empty callback. Their appearance cannot prove removal. `A/app/routes/_app/releases.tsx:67`, `A/app/components/deploys.tsx:365`, `A/app/lib/act.ts:1`, `W/components/toolbar/filters.tsx:45`, `W/components/picker/field.tsx:179`, `W/components/message/attachments.tsx:63`, `S/app/ui/review.tsx:204`.

## count

Count parses its display string for animation. Shell and Table display quantities separately. The touch filter trigger omits the count present on desktop. Requests substitutes zero while waiting for its total. `W/atoms/count/base.tsx:21`, `W/components/shell/tree.tsx:213`, `W/components/table/index.tsx:217`, `W/components/toolbar/filters.tsx:94`, `A/app/routes/_app/requests.tsx:72`.

Use tabular human numerals in secondary ink on the subject baseline, aligned at the end of repeated rows. In a control inherit its ink. No disc, rolling digits or leading plus to signal urgency. Keep a known zero when it answers the question. Omit a zero attention badge, not a zero balance. An unresolved quantity is not zero. Format from the real number, keep the unit and distinguish loaded, selected and eligible totals. Never abbreviate a quantity governing consent. If navigation must cap a large count, expose the exact value with the destination and in the destination's accessible description when known. A supplied range stays a range.

Let a long scope wrap before it pushes the number off screen. Check Filters after folding, Requests after changing scope, and Stead's page count alongside a distinct number of possibly outdated pages. Announce a deliberate selection once, not every background increment. `C/tokens.ts:1345`, `W/components/section/head.tsx:110`, `S/app/routes/__root.tsx:263`, `S/app/routes/system/-components/knowledge.tsx:193`.

## status

The same value can be a tinted outlined chip when a custom label is supplied, a plain value in a row or a badge after a title. Running replaces a dot with a spinner. Compact Canvas can show separate status and warning dots. `W/atoms/status/base.tsx:35`, `W/components/row/status.tsx:11`, `W/atoms/row/badges.tsx:123`, `W/atoms/status/dot.tsx:25`, `W/components/canvas/node.tsx:537`.

**One readable mark and word.** Use an unboxed line, smaller than the subject. Put a fixed mark before the first word. A custom label changes the wording, never the container. Use the localized state if the supplied label is blank. Reserve a well and chevron for changing the state. Keep an option's selection check separate. Give independent states their subject names, not an unexplained stack of dots.

| Meaning | Treatment |
| --- | --- |
| Active, idle | Solid point or open circle with an explicit word. Use an information glyph for a general notice. |
| Running, waiting | Open arc with the actual activity, or a clock and the dependency. A paused operation says why and when it can resume. No spin for a queued job or disconnected read. |
| Done, attention, failed | Check, warning triangle or alert circle. Keep the reason in normal reading ink. The semantic ink belongs on the mark, not a whole row. |
| Added, removed, changed, unchanged, stale comparison | Keep plus, minus, pencil, equals and history in an aligned column. Pair with words or a labeled before/after comparison. History means the compared version is outdated, not that the network is down. `C/list-state.ts:932`. |

Use a bare dot only as reinforcement of visible wording. No pulse or scaling on updates. In Requests compare Outcome in the grid and the compact list. In Deploys keep Install failed and the cause ahead of environment and commit. In Stead distinguish a changed capability from its current availability, and a paused run from a paused read. In Freeform retain the issue count and its path to the affected step even when the map cannot fit the warning. No tooltip-only distinction. `A/app/routes/_app/requests.tsx:29`, `W/components/table/phone.tsx:80`, `A/app/components/deploys.tsx:97`, `S/app/routes/system/-components/capabilities.tsx:500`, `S/app/ui/run-view.tsx:211`.

## spinner

Use one high-contrast open arc in the host's icon slot for an indeterminate wait. Keep a named busy state on the owner immediately. Delay only the graphic. Keep the verb and number readable, replacing a decorative icon rather than obscuring the label. With no icon space, place the progress words beside or below the control. A longer task deserves a sentence, not a larger spinner. For a known amount show the real completed portion with units instead. Never indicate completion from elapsed time.

Current paths include a turning ring, three changing characters, a centered overlay on a fading button and a named Checking line. Keep the last pattern for code verification. On reduced motion use a still mark and words. Change the preference while waiting: rotation, character updates, swaps and visual timers must stop without delaying the answer, deadline or cancellation. `W/atoms/spinner/index.tsx:18`, `W/components/button/base.tsx:127`, `W/components/input/code.tsx:69`, `W/lib/scramble.tsx:122`, `W/lib/swap.tsx:49`, `W/globals.css:110`.

## banner

**Keep the consequence in the flow.** Put a sentence next to a first-line mark, aligned with the affected content. Place one labeled remedy at the end if both fit, otherwise below at the text start. Give a blocking or independently actionable notice one soft surface. A contextual explanation inside an existing decision needs no further box. Group related messages. In Deploys, put the serving version under the deployment status with Cancel, not beside it in another banner. In a long validation list show a summary linking to the affected fields instead of a wall of alerts. `A/app/components/deploys.tsx:139`, `S/app/routes/system/-components/step-sheet.tsx:438`.

The current banner makes the entire region inert when tone or action waits. Failure sets the alert role on the whole group. Keep known words readable immediately, reserve only the unknown control, and link a blocked reason below it. Announce the changed sentence once, politely for ordinary status and immediately for a new critical interruption. Urgency is not equivalent to failure. Keep controls and ticking time outside the announcement. `W/components/banner/index.tsx:72`, `W/components/banner/index.tsx:110`, `A/roster/examples/banner.tsx:26`.

**Time changes eligibility.** The pending bar isolates its sentence, but the fill starts from observation and can inherit an earlier fraction. Use the actual deadline in readable local time, not just a hidden countdown. Show a progress track only with a known interval for this operation. An expiring pairing code is not progress toward pairing. At expiry remove the code and offer renewal. For approved work not yet sent show the planned send time and eligible Cancel. Offer Undo only for safe restoration. When the opportunity closes, keep the last confirmed outcome or show Checking status. Expiry proves neither success nor failure. Check remount, background return, deadline change and action by another device. `C/react/clock.ts:17`, `C/clock.ts:25`, `W/components/banner/pending.tsx:80`, `S/app/routes/system/-components/devices.tsx:372`, `S/app/ui/review.tsx:535`, `S/app/ui/undo-window.tsx:15`.

Stead currently picks offline or lost before urgent and uses failure tone for urgency. The TV can show the urgent sentence and counts. Keep a permitted urgent consequence first on the private device. Put connection and last confirmation alongside, not in place of it. Show paused work in its own context. A shared presentation must not inherit private notices, counts, accessible labels or announcements. `S/app/routes/__root.tsx:237`, `S/app/ui/tv-board.tsx:81`.

## toast

The queue is shared. Gate also mounts the host. Failure gets higher priority but the same timeout. Examples check a dialog name, not announcement, focus return or dismissal. Stead offers a fresh callback from a failed fetch toast. `W/lib/toast.ts:22`, `W/components/shell/host.tsx:23`, `W/components/gate/index.tsx:121`, `A/roster/examples/toast.tsx:25`, `S/app/routes/system/-components/repos.tsx:94`.

Show one brief acknowledgement at a time on a raised opaque surface near the lower trailing edge, centered in a narrow pane. Keep it above safe areas, keyboard, composer and persistent actions. Use a small mark, wrapping sentence and named Dismiss. An optional View destination must remain reachable elsewhere. Move it below the sentence if crowded. Queue behind a modal or use the active surface's own feedback. Never cover focus. Merge repeated confirmations of the same event, not unrelated outcomes. Clear obsolete notices on identity change.

Announce once without taking focus. Pause the timeout during hover, focus, touch and interruption. Support keyboard dismissal while inside, tapped close and cancellable swipe. A vertical scroll must not dismiss. Restore focus only if the removed notice held it. A brief fade is enough; under reduction omit travel and fade. A known limitation, refused input, unknown outcome, approval or sole recovery path is never a timed notice. Compare the showcase's unconfigured passkey with a confirmed nonessential save. `W/components/toast/index.tsx:39`, `W/components/toast/layer.tsx:13`, `C/roster/toast.ts:7`, `A/app/routes/sign-in.tsx:65`, `S/app/routes/system/-components/agent-file.tsx:162`.

## missing

The missing frame uses the empty layout. [Navigation](visual-navigation.md) covers the return destination and Stead's custom Not found pane. Flow binds its pane to the graph: an absent selected step in a healthy graph yields empty title and description values, not a failed graph request. Recover the selected step separately from the graph. `W/components/missing/base.tsx:36`, `W/lib/empty.tsx:35`, `A/app/routes/_app/flow.$stepId.tsx:14`.

**Keep the place, replace only the unavailable subject.** Use a short heading, plain explanation and named safe destination in the reading column. No warning illustration, empty card or automatic refresh. In a split leave the list usable. Within a field or section use a short local sentence instead of page navigation. Outside the shell use the Gate column. Name Home as Home. Use Back only for a valid return, never the same missing address.

Check an invalid URL, deleted step, previously visible record removed during refresh and restricted destination. Expose a specific permission remedy only when allowed. Otherwise give the same neutral response as absence, including history labels, page title, counts and speech. On a navigation move focus to the new heading. On local disappearance move it only if the active control was removed.

## Feedback across frames

**Reserve a place for the explanation outside the replaceable content.** Keep it directly under the region heading or above the affected value when untitled. Put the meaningful sentence before its remedy. Do not dim the entire surface. A stable announcement outside the busy subtree reports meaningful transitions, not every row, polling cycle or timer tick.

| Condition | What remains visible and usable |
| --- | --- |
| Not requested | No spinner or empty claim. If a choice is required, name it by the dependent control. Keep unrelated work active. |
| First load | Keep known labels and actions. After a noticeable wait reserve a few still, low-contrast lines matching the role, a short bar for a figure, a longer one for an identifier, a circle for an unknown avatar. No simulated data, text selection, focusable controls or spoken filler. Replace in place as soon as the answer arrives. |
| Empty or no match | Put a short explanation and first useful action at the content start. For an entire blank workspace, center the compact invitation as in Freeform. For no match keep the filter visible and offer Clear search. No repeated None panels. A local empty collection and a bound one deserve the same answer. |
| Refresh, more or streaming | Keep authorized content, focus, selection and scroll. One small heading indication for a shared refresh. Additional rows wait or fail at the gap. A stream shows actual content with its own status, not a page spinner. |
| Refresh failed | Keep permitted same-scope content with “Last confirmed …” and a local refresh action. This applies even to a previous empty answer. Clear live-only or revoked material immediately. Do not let stale eligibility authorize a write. |
| Paused or offline | With no answer, stop activity and explain the pause above still reserved space. With a permitted older answer show both freshness and connection in one line. Suppress futile retry while disconnected. A reachable service returning an error is not proof the device is offline. Reconnect once and clear the warning only after reconciliation. |
| First failure or blocked operation | Put an alert mark and specific readable reason beside the affected value. Preserve known words and permitted drafts. Keep a resolvable block focusable without dispatch. On retry retain the reason, focus and a single busy target until it settles. A permanent refusal needs a remedy, not a loop. |

The inherited default pulses, while Stead selects scrambling across text, figures and identifiers. The frame reduces idle and a paused first load to the same still shape. Stale wins over paused in its state line. Shell place groups can flag still placeholders as busy. Do not depend on that shape alone for the words or activity. `C/paint.ts:27`, Stead `packages/server/slotform.config.ts:104`, `W/lib/region.tsx:30`, `C/read.ts:129`, `W/lib/read.tsx:282`, `W/components/shell/index.tsx:462`.

**Acceptance under interruption**

- In Requests, disconnect after a search returns no matches, then change the search. Never present the old empty result as evidence for the new query. In Sprints fail only owners. Keep tasks, explain unavailable assignment and recover only the failed source. The current frame can see failure in any input but retry only its first unclaimed read. `A/app/routes/_app/requests.tsx:113`, `A/app/routes/_app/sprints.tsx:43`, `C/read.ts:115`, `C/read.ts:675`, `C/react/read.ts:148`.
- In Stead, fail history and then the conversation record separately. Thread keeps the composer outside the log, but an enclosing failed Pane replaces the entire Thread. Preserve a permitted draft independently. Require a known, authorized destination before sending. Never treat missing session information as permission to send somewhere else. `S/app/ui/conversation.tsx:282`, `S/app/ui/conversation.tsx:461`, `W/components/thread/index.tsx:288`, `W/components/pane/index.tsx:268`.
- In the Recovery study's Atlas archive, keep the subject and consequence on the original surface. An unknown reply offers Check status, a refusal returns to Review request and safe confirmation, a failed repeatable preview offers Retry preview. If the write succeeded but the list failed to refresh, show success with stale list recovery, never a second write. Repeat in a sheet and after resize with the keyboard open. Verify one announcement and one eligible recovery per operation, including after a late answer. See [submission and recovery](data-review.md#one-submission-and-one-recovery-path).
