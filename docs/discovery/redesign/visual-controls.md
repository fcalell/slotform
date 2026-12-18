# Decisions, editing and selection

**Make it obvious what can change, which choice is current and when a change takes effect.** The [action direction](../../design/actions.md) is agreed. The treatments and acceptance cases below are proposals. The [operation trace](controls-review.md) covers execution and recovery. Source references use its path key and include local, unreleased changes.

**What the examples miss**

| Boundary | Evidence and consequence |
| --- | --- |
| Local controls and data-backed hosts | The unbound port runs callbacks, but even constant button offers reach query hooks. A task sheet reaches the mutation hook without a form. Confirmation uses the sheet base directly. Prove local search, a command, confirmation and a task sheet without a query provider separately from bound writes. `C/react/port.ts:47`, `C/react/acts.ts:301`, `C/react/read.ts:73`, `W/components/sheet/task.tsx:19`, `W/components/sheet/form.tsx:57`, `W/components/form/derive.tsx:50`, `C/react/form.ts:236`, `W/components/sheet/confirm.tsx:33`. |
| Changing presentation | The pane keeps a labelled and a glyph path. Deploys passes static filters and a constant search string. Use Releases for actual filter state, not the Deploys picture. `W/components/pane/head.tsx:144`, `A/app/components/deploys.tsx:362`, `A/app/routes/_app/releases.tsx:20`. |
| Choices with consequences | The plan examples supply recommendations in both controls. The compact option omits the recommendation. The list omits the trailing chip. The Members invite even preselects the recommended permission. Preference, explanation and consent must survive presentation changes independently. `A/roster/examples/picker.tsx:41`, `A/roster/examples/picker-list.tsx:18`, `W/components/picker/body.tsx:319`, `W/components/picker-list/index.tsx:166`, `A/app/routes/_app/members.tsx:136`. |

The dark captures in `review-r1xy7` show why a new composition matters. At 1920, Settings puts Default region across the screen from its label and cuts off the region code after Frankfurt. Keys stretches a name field nearly across the pane. At 320, Deploys uses similar shapes for removable filters and inert facts. Work shows a lone Stead selector at the right. Sign-in offers two equally strong actions. These are inherited screens, not renders of the proposals.

Use the **Hybrid** grouping from Surfaces. Keep ordinary settings on the page. Put one backing behind an independent decision, not a card around each field. In neutral light, use a pale well and dark ink, with inverse ink for the principal action. In dark, lift the well above the page and reverse the ink pair. A brand may replace that pair only with legible foregrounds in every state. Graphite uses the same roles with the rounded, borderless, overlay-shadow treatment from Geometry. Keep a strong functional keyline wherever the well alone cannot locate a field, especially empty and against a decision surface. Never use a decorative edge, color change or shadow as the only cue.

Keep the field and button baselines together. Size targets independently of the glyphs. Hover lightly shades the target, press deepens the shade, release restores it without shifting text. Inset the keyboard ring where a row or overlay clips. Keep it independent of selection and error, including in forced colors. Use short fades for layers and no motion for reflow. With reduced motion, show the final state immediately and replace spinning with a static mark and status words.

## button

**Read the verb before the treatment.** Use a compact rounded rectangle, centered semibold label, optional leading symbol and plain trailing count. A principal action reverses the ink pair. A peer has a soft solid ground. A utility is bare until engaged. Destructive text names the loss in danger ink, never promoted just because it is the only control. Give a label more height rather than hiding the object of the verb.

Apply the **Contextual** Links study to actual roles. “Open the item” can be a prominent destination, “Show on the canvas” a quieter underlined link. Both stay anchors, including copy and modified clicks. Inside text, use a solid underline for a destination and a dotted underline for a command such as Resend. Keep the line's type and any meaningful count. Move a crowded or consequential command below the sentence rather than inserting a full control or overlapping hit areas. Only a repeated action or utility may reduce to a named square glyph. Give each a subject, not a row of identical “Edit” announcements.

**Pressure.** Text now chooses inline placement before link styling. Inline commands pass destructive intent and show counts. A plain link still omits its supplied icon. An unhosted blocked icon loses its reason. A pane even mounts separate label and icon presentations. Use one live action across resize. Keep its label through waiting, reserve progress space and lock once at activation. A resolvable block stays reachable: key or tap shows the linked reason below, or anchored to a lone glyph. No tooltip dependency, dispatch or live blocked URL. Prove this with a local command without a data plugin and a bound command that changes presentation while pending.

`W/components/button/index.tsx:108`, `:205`, `:245`, `W/atoms/button/link.tsx:44`, `W/components/button/base.tsx:127`, `W/components/pane/head.tsx:140`, `A/roster/examples/text.tsx:25`, `A/roster/examples/button.tsx:87`, `S/app/ui/run-view.tsx:237`, `:433`.

## action-bar

**Compose one decision.** Put effect and destination first, recommendation with its reason next, then the verbs on the same surface. Align the group to the reading column's end. If labels cannot fit together, stack full-width in reading and Tab order. No orphaned last button. In Actions, Later is quiet, Request changes is strong because the recommendation explains the duplicate events, and Approve and land is directly available. Equal alternatives get identical weight. In Sign-in promote Continue once across the form and the separate action group. Show a configured passkey alternative with its prerequisites. Omit an unconfigured demonstration action.

**Confirmation.** Give the question a short title, exact subject, consequence, then safe exit and specifically named action. On destructive prompts emphasize and focus the safe exit, not the red verb. For Delete deploy, keep the exact commit selectable above the matching input. Allow paste. Show mismatch there. A changed subject clears the match and requires fresh review. Missing presentation blocks with a reason. Return focus to the current initiator on cancel. In **Recovery**, lost archive reply means Check status, refusal means Review request, safe preview failure means Retry preview. Show one persistent recovery at the decision, not a stack of notices.

**Bulk and time.** Requests needs the selected count, eligible total and scope beside Select all and Clear, above the actions when tight. Never let a query change silently retarget Delete. Keep conflicting navigation, selection and overflow locked through review and execution, including grid shortcuts and phone checks. In Stead, replace an accepted decision with a naturally sized status line and eligible Cancel or Undo. A wrapped sentence must not overlap the next section. Expiry removes the opportunity, not the status.

The bar now follows DOM order and locks siblings, but the last position still determines submission, emphasis and overflow. Reorder or remove an offer during Save: the same action must stay busy, not its new neighbor. Keep the form's submission separate from array order.

`C/action-bar.ts:12`, `W/components/action-bar/base.tsx:133`, `:191`, `:211`, `:249`, `W/components/sheet/confirm.tsx:20`, `C/react/confirm.ts:22`, `W/components/gate/index.tsx:144`, `A/app/routes/sign-in.tsx:55`, `A/app/components/deploys.tsx:299`, `A/app/routes/_app/requests.tsx:72`, `S/app/ui/review.tsx:539`, `:565`.

## toolbar

**Scope first, tools second.** Use the Adaptive Toolbars study without its fixed width switches. Put the current view and named scope at the start, a bounded search well next, then filters, sort and utilities. Keep the principal command visible near the title. In Work show Lead: Stead, then Repo only when applicable. In Deploys leave the list metadata plain so removable Branch and Author stand apart.

Measure the actual pane, selected text and targets. Fold optional filters under Filters with the number of active dimensions, including on touch. Keep their named, removable values below. Move secondary tools such as Export, then Sort, into More as needed. Keep the sort direction readable even when its command moves. Give search its own line before squeezing the query or dropping scope. Keep route links and current destination distinct from value selection.

Today's count and touch rule ignores children. Clear all starts independent changes. In Releases, verify clearing Stage preserves search and distinguishes no matches from no releases. In a split pane, open Filters, resize, remove a value and clear all. Preserve query, scope and focus. Apply one coherent change and report results once.

`C/list-state.ts:264`, `W/components/toolbar/index.tsx:57`, `W/components/toolbar/filters.tsx:60`, `:94`, `W/components/toolbar/tabs.tsx:20`, `A/app/components/deploys.tsx:362`, `A/app/routes/_app/releases.tsx:67`, `S/app/routes/work/route.tsx:40`.

## menu

**A list of verbs, not a second toolbar.** Place a single raised surface against the trigger, clamped to available space. Use a titled sheet when reach or available height requires it. Give icons a shared column only when present. Align wrapped labels and explanatory lines. Separate destructive items last with space, not another box. Name More by subject. Keep an expanded trigger shaded, a pointed row lightly shaded and the keyboard cursor independently outlined.

Both paths remove blocked destinations. Labels still truncate and pending identity uses a position. A failed menu read can produce a blocked “More” inside More. Keep known actions usable, identify the unavailable group and offer to reload it. Expose blocked reasons at reading contrast. Check arrow navigation and typeahead in the popup, Tab in the sheet, and Escape from Revoke device back through the active layer. A disappearing row returns focus to the next surviving subject. Resizing or resolving another offer must not move pending feedback to another command.

`W/components/menu/base.tsx:39`, `:48`, `:155`, `:185`, `:248`, `C/acts.ts:151`, `W/components/row/acts.tsx:77`, `A/app/routes/_app/releases.tsx:40`, `S/app/routes/system/-components/devices.tsx:150`.

## form

**One readable task from input to result.** Constrain the label, value, preview and action group together, aligned to the page's text start. Use headings and larger vertical gaps between groups. Reserve the distinct surface for a review or separate interaction. Sheets and gates supply that surface already. An immediate settings group explains when changes save and shows progress beside the changed value. A staged form ends with its own submit, never an extra Save for each group.

In Keys, show Name, Scope with its access consequences, masked Token, Expires and Note. Put a labelled draft preview below, not a false empty message on failure. Show the authorized result ID as copyable text on success. Automatic, configured and dedicated presentations must preserve the [same input and result](controls-review.md#same-input-and-result-different-amounts-of-presentation). In Stead, reading a package is not installing it. Show the inspected package and fingerprint before the new decision. Renewed helper impact replaces the prior review without discarding edits or claiming success.

**Pressure.** The current submit path can catch a failed completion callback as a write failure. Group values have their own load path. Keep a single labelled owner for a standalone slider or an embedded value, even when form layout stacks. Keep independent groups editable. Gate every affected write, including immediate changes, on resolved permission and required data. Preserve edits through stale refresh, refusal and canceled review. If the write succeeds and the read fails, show saved plus refresh unavailable, with only a read retry. Verify a later edit survives the earlier reply.

`W/components/form/base.tsx:92`, `:171`, `W/components/sheet/form.tsx:27`, `C/react/form.ts:304`, `:472`, `:630`, `A/app/routes/_app/keys.tsx:31`, `:57`, `S/app/routes/system/-components/add-lead.tsx:67`, `:129`, `S/app/routes/system/-components/agent.tsx:370`, `:417`.

## form-field

**Keep the label close to what it names.** Start a creation field with a persistent label and quiet inline Optional. Put the well underneath, then supporting text. For repeated settings align the label and explanation opposite a nearby value column. Let the value grow to fit Frankfurt before stacking. A compact switch can stay beside the name. Let long prose take the full measure. Show locked values as readable facts with the reason, not faded editable boxes.

Keep essential instructions when adding a refusal. Put a mark and corrective sentence directly under the affected value. Preserve a separate focus ring. The grouped branch currently skips the ordinary disabled, blur and invalid wiring. Give compound controls the same named group, associated hint, issue, lock and actual focus target. Opening a nested picker is not leaving the field. On submission focus the first visible invalid answer, not its remove button. Summarize hidden or form-wide problems once at the decision. Verify a locked member role and an invalid grouped choice with keyboard and speech.

`C/roster/form-field.ts:40`, `W/components/form-field/index.tsx:129`, `:184`, `:208`, `:258`, `C/react/form.ts:643`, `A/app/routes/_app/settings.tsx:104`, `A/app/routes/_app/members.tsx:174`, `S/app/routes/system/-components/agent.tsx:274`.

## input

**One well, one caret, one Enter owner.** Keep start padding, value baseline and end actions steady. Use the same field for embedded search and standalone entry. A search glyph and scoped name persist after the hint disappears. Keep typing available during results refresh. Do not lose errors just because a host owns the label.

| Case | Treatment and acceptance |
| --- | --- |
| Text, email, number, date | Preserve native entry and autofill. Keep unit text fixed and associated with the number. Preserve partial decimals and report invalid precision without rounding. A calendar day is not an instant. Keep time and zone when required. An unchanged value must round-trip. |
| Source, prose, lines, structured data | Wrap a single technical path without changing its value. Use mono only for technical content. Multiline text grows with the draft, keeps newlines and puts a word budget below at the end. Name excess in words. Do not silently flatten typed lists. Enter during composition never commits. In a single line, Enter submits the form or commits the standalone field. A trailing test command is explicit, never a second Enter effect. Escape restores the field edit before the host dismisses. |
| Secret | Mask entry. Display saved presence from safe metadata, not a suffix sliced from a supplied field value. Pair Replace and Remove as secondary verbs that wrap below. Stage removal with other changes unless the operation explicitly commits immediately. Cancel restores presence without exposing the secret. |
| Verification code | One named sequence with grouped digits, active position and room for paste or autofill. If slots cannot fit, use one continuous field. In showcase sign-in, filling the code readies Verify, not a second automatic send. Checking and refusal share one associated line. Resend is distinct. |
| File | Show Browse and allowed type and size before selection. Drag highlights the same well. Keep the file name, extension, size and named remove action accessible. Reject an excess drop as a whole. A failed replacement must identify the retained file before submission. Verify same-file reselection and an oversized Stead wake model before reading bytes. |

The source Enter path requests submission while the form only prevents default. A trailing action can also run after field commit. File drop takes only the first entry. Saved removal sends immediately. These are different failure paths behind similar controls.

`W/components/input/index.tsx:135`, `W/components/input/base.tsx:76`, `:87`, `W/lib/commit.ts:15`, `W/components/form/base.tsx:209`, `W/components/input/prose.tsx:46`, `W/components/input/code.tsx:49`, `W/components/input/file.tsx:67`, `W/components/input/drop.ts:5`, `W/components/input/refusal.tsx:13`, `C/react/form.ts:514`, `:609`, `A/app/routes/sign-in.tsx:31`, `S/app/routes/system/-components/room.tsx:408`.

## slider

**Read the quantity without looking through a finger.** Put the label and a stable, tabular value with unit above a thin rail. Let the label wrap. Use a solid leading span and a contrasting round thumb with its own ring and generous target. Support track taps, arrow steps, Home and End. Offer precise value entry for fine adjustments. In the dock, retain elapsed and total time outside the seek rail and a spoken value for bare controls.

Current code substitutes the minimum for painted data. Stead clamps incoming readings and prepares “set” wording from the requested value. Show unavailable instead of a fictional minimum. Show an out-of-range reading as reported, not as the nearest endpoint. Follow the pointer without easing. Cancel restores the prior value. Commit Reserve once on release, not on each preview. Volume is a live local adjustment. For a device show target and requested value until observed. A refusal restores the confirmed reading with an adjacent explanation. Test a half-step change followed by a newer reading from another controller.

`W/components/slider/base.tsx:56`, `:93`, `W/components/dock/index.tsx:210`, `:238`, `A/roster/examples/slider.tsx:17`, `S/app/routes/system/-components/usage.tsx:415`, `S/app/ui/view-host.tsx:529`, `S/app/lib/view-tree.ts:271`.

## switch

**Show a binary setting, not a pending promise.** Align one short track with the first line of the setting. Use a solid contrasting thumb at start for off, end for on, with restrained active ink. Ring the whole track. The label toggles with it, but a neighboring destination never does. Use Space, tap or click. Only the thumb travels, briefly. Keep the position readable without motion or hue.

Use this for Weekly summary and the local Only what changed filter. Use checkboxes for staged capability marks collected before Save. Use a review action instead of an instant toggle when changing access needs consent. Loading is not off. A genuinely optional boolean with an inherited state needs a named choice, not a two-position switch. Serialize immediate saves by setting. Show Saving beside the provisional position, reconcile once and explain refusal in the same row, including embedded rows. Check rapid reversal and loss of permission without silently showing the wrong final position.

`W/components/switch/base.tsx:39`, `W/components/row/index.tsx:562`, `W/components/form/derive.tsx:117`, `C/react/acts.ts:74`, `:277`, `A/app/routes/_app/settings.tsx:127`, `S/app/ui/review.tsx:458`, `S/app/routes/system/-components/capabilities.tsx:96`.

## picker

**Closed means legible, open means comparable.** Put a field value in the input well with a trailing chevron. In a row or record use the actual value and chevron, not an inert-looking badge. In a toolbar keep the dimension visible. The shell switcher names the active account. The phone Requests sort trigger currently reads Choose. Say Sort and expose the field and direction when set. Do not bury the current scope in More.

Give the popup or titled sheet one scrolling list. Keep search above long catalogs, group names at the start, a single identifying glyph or avatar where useful, a wrapping label and detail, and a reserved end column for the check. Distinguish highlighted from chosen. Keep an extra action such as Create separate below, with its own reason. Single choice closes. Multiple choice keeps search and selection open, with individually removable values in the field and a count plus access to the full set when crowded.

**Pressure.** A missing selected ID can disappear from the trigger. Keep the last authorized value visibly unresolved until revalidated. Distinguish loading, no choices, no matches, missing access and retryable read failure. Change runtime twice and deliver model lists backwards. Only the current set can validate submission. Across virtual rows and a popup-to-sheet change, preserve search, active ID, position and focus. Keep the active item mounted. Escape dismisses one layer and returns to the actual trigger, not whichever expanded control was found last.

`W/components/picker/field.tsx:139`, `W/components/picker/row.tsx:52`, `W/components/picker/body.tsx:217`, `:412`, `:584`, `:748`, `W/components/pane/context.tsx:17`, `W/components/shell/switcher.tsx:49`, `W/components/table/phone.tsx:185`, `A/app/routes/_app/sprints.tsx:28`, `A/app/components/deploys.tsx:402`, `S/app/routes/system/-components/agent.tsx:288`.

## picker-list

**Show the trade-off in place.** For plans, permissions and questions, use a visible list under one prompt. Start each row with a ring and dot for one choice, square and tick for several, aligned with the label's first line. Keep the cost or consequence underneath. Explain a recommendation in words, separate from the selection mark. Preserve a blocked option's explanation even when already chosen. Permit removal where allowed. A dash means partial selection, never loading.

Make the label a target. Use arrows within a radio group and Tab and Space for checks. Keep option names, reasons, group and position accessible through scrolling. Grid and phone selection must expose the same mixed state and scope without opening a record. In Stead, anchor Your answer and the optional note below the group, not under whichever choice was first. Remove that choice without moving the caret or losing text. Keep identity through recommendation reorder. For Add a step, group the operations, not just insertion locations. Offer search as the catalog grows, without an All tab.

Multiple choice currently depends on the shape of the value. Start optional Channels without the example's seed. Compare a compact picker and a checkbox list. Both must preserve omission versus clearing and submit a collection after the first choice.

`W/components/picker-list/index.tsx:190`, `:232`, `:316`, `:345`, `W/atoms/switch/checkbox.tsx:56`, `W/components/table/grid.tsx:508`, `W/components/table/phone.tsx:151`, `C/list-state.ts:250`, `C/form.ts:651`, `A/roster/examples/form.tsx:105`, `A/app/routes/_app/members.tsx:113`, `S/app/ui/question-sheet.tsx:59`, `:213`, `S/app/routes/system/-components/add-step.tsx:84`.

## picker-segments

**All alternatives visible or no segments.** Set short exclusive values on one quiet track. Give the chosen value a solid neutral tile with a check, not the underline of a route link. Reserve mark space so moving selection never shifts words. Use one radio-group Tab stop and arrows. Keep page navigation as anchors with a current-page indicator.

Today both use a scrolling, truncated strip and reveal the selection on resize. Form derivation strips details. Keep Tailscale and Reverse proxy together when they fit. Translate the Environment example or zoom until it no longer fits. Switch to the labelled radio list before clipping, also when a reason or recommendation needs a line. Preserve value and focus without triggering selection or scrolling the page.

`W/components/picker-segments/index.tsx:23`, `:59`, `:91`, `W/components/form/derive.tsx:211`, `W/components/toolbar/tabs.tsx:16`, `A/roster/examples/picker-segments.tsx:5`, `S/app/routes/system/-components/reach.tsx:148`.

## rules

**Read a mapping or a condition as a sentence.** In team mapping, align source, directional arrow, destination and named Remove. For deploy alerts, align field, operator and typed value. Keep the operator in words. If editable, offer only compatible choices. A unary condition needs no empty value box. Keep Add a condition at the start beneath the last row. In a narrow inspector stack labelled terms, turn the mapping arrow down and keep Remove attached to its own row. Measure the inspector, not whether the screen accepts touch.

Use the Freeform studio distinction between a compatible source and a literal. Make that choice explicit next to the value. Show the source path, type and destination together. Keep each mode's unfinished value. The current mode change writes an empty answer and the literal's trailing command can be triggered by Enter. Stead also keys rows by the editable destination. Keep stable draft identities. Never submit an empty reference or collapse duplicate names into one row.

Verify rename into a collision, delete then add, and return from a picker with the inspector resized. Focus the new field on Add, next surviving row or Add on removal. An incompatible upstream edit leaves a visible issue at the mapping and on its inspector tab. It must not change active work.

`W/components/rules/index.tsx:83`, `:148`, `:222`, `C/roster/rules.ts:73`, `W/components/input/base.tsx:96`, `A/roster/examples/rules.tsx:70`, `:146`, `S/app/routes/system/-components/step-sheet.tsx:186`, `:204`, `:230`, `:270`.

**Evidence boundary.** Menu and form-field are internal hosts. Checkbox, radio and confirmation are embedded paths. Showcase slider, segments, list and rules examples are not proof of working app journeys. The studies are design comparisons, not implementation evidence. All proposed cases still need live keyboard, touch, assistive technology, zoom, motion, theme and failure checks.
