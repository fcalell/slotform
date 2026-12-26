# Visual foundations and actions

The agreed intent. [Operations](operations.md) decide whether an action may be repeated.

Slotform is an independent framework. Stead is a demanding consumer, not the definition of its API: a shared deficiency is fixed in Slotform, a product's own experience stays in the product.

## Foundations

- Plus Jakarta Sans for human text. IBM Plex Mono for code, paths, identifiers and technical output, not for ordinary numbers, dates or prices.
- Lucide icons.
- Balanced density throughout. It is a rhythm, never a reason to shrink a touch target, and a target is sized apart from its glyph.
- A consumer chooses its brand, not individual measurements. Slotform derives scales, contrast, responsive behavior and accessible states from a few choices.

## What an action is

An action navigates, runs a command or opens an interaction, and it means the same in every host. The consumer states what it does and its role. Slotform chooses the presentation from the placement, the importance and the space.

- **Importance, recommendation and destructive intent are independent.** Equal choices have no primary action. A destructive decision emphasizes the safe alternative.
- **Order is reading order only.** It never carries emphasis.
- **Importance is one flag, not a scale.**
- **Labels stay visible** on decisions, menu items and consequential actions. Toolbar utilities and repeated row actions may be an icon with an accessible name.
- **An interaction owns its state, its reads and its submission.** The consumer supplies it as a component and never chooses its container. Opening it does not mean it succeeded.

## Sending

- One deliberate press is one submission. Equal requests are distinct, and nothing is sent again by itself.
- The terms are fixed before the review. The review is withdrawn when the caller, scope, subject, input, permission or availability changes.
- One caller's writes leave in the order they were pressed. Stopping work does not wait behind them.
- A write that depends on one whose outcome is unknown waits, says why and can be discarded. Unrelated writes leave.

## Availability

- No visible action silently ignores the user. The consumer supplies the reason it cannot run, and Slotform makes it readable by keyboard, touch and assistive technology, not only on hover.
- When the user can resolve the block, the action stays focusable and says what to do.
- A pending action keeps focus, shows progress and cannot run twice.

## Confirmation and recovery

If a required confirmation cannot be shown, the action does not run and says why. Slotform owns recovery:

- **Unknown outcome:** offer a check of that submission where the app records them, otherwise say it may have gone through. Never offer a blind retry.
- **Refused:** return to the action as it stands now, with its confirmation asked again.
- **Proven not to have run:** offer to try again. An error that looks transient does not prove it. A callback is run again only where the one write it had started did not run, so nothing that applied is sent twice.
- **A read that failed after a write:** ask the read again, never the write.

## Adaptive presentation

The application describes the purpose, subject, actions and content once. Slotform chooses the presentation from the usable space in the host, not the device, and that space changes with text size, the keyboard and neighboring panels. Consumers write no breakpoints, device branches or separate mobile components.

- A destination keeps its navigation and its way back. A contextual task may change its container. A canvas keeps the chosen view. Not every tight fit becomes a drawer.
- Crossing a boundary in either direction keeps the subject, selection, reading position, focus, draft, validation and pending work. Resizing never navigates, dismisses, submits, retries or changes reviewed terms.
- A real change of identity, membership or permission still takes effect.
- A task is one identity in every presentation: its caller, scope, operation, subject and purpose. Another subject never inherits its edits, confirmation, pending work or failure. Edits that would be lost are asked about first, except where the caller is gone.
- **Inspectors** stand beside the workspace, which stays interactive, when both fit legibly. Otherwise the same task is modal. Closing respects edits and pending work, and focus returns to the inspected subject.
- **Toolbars** keep the current scope, the active filters and the important actions in reach as space narrows. The rest moves into overflow by purpose, not by position.

## Message composition

In a multiline composer Enter starts a new line. Send is visible, and Ctrl+Enter or Command+Enter does the same with the same availability. Neither sends while an input method is composing. This holds in every host and at every width, and does not change Enter in ordinary fields.
