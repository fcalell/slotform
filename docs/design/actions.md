# Visual foundations and actions

Intended behavior, not a released component contract. [Operation semantics](operations.md) determine whether an action may be repeated.

## Visual and action design

Slotform is an independent framework. Stead is a primary consumer, not the definition of its API. Fix shared deficiencies in Slotform; keep product-specific experiences in Stead. Consumers express intent, not individual measurements.

- Plus Jakarta Sans for human text. IBM Plex Mono for code, paths, identifiers and technical output, not ordinary numbers, dates or prices.
- Balanced density throughout. Lucide at native stroke, normally 20 px, smaller inline and larger for prominent actions. Size interaction targets separately from glyphs.
- Derive related scales, contrast, responsive behaviour and accessible states. Consumer choices are brand colour and assets, corner treatment, borders and elevation: the theme's `hue`, `radius`, `edges` and `elevation`.

Balanced is the default rhythm, not a reason to shrink a touch target. Avoid independent settings for font ramps, icon stroke, hit area and each interaction state. Aesthetic choices are distinct from mechanics the framework can infer. Graphite is a consumer preference, not the required look of every app.

## Contextual actions

Slotform distinguishes an action's purpose, its visual emphasis and whether it is recommended. Equal choices need no primary action. For destructive decisions, emphasize the safe alternative by default.

## Action architecture

Use one semantic action model across hosts. An action navigates, runs a command or opens an interaction. The owner coordinates execution and recovery even when the presentation changes. Forms own submission. Array order controls reading order only.

Consumers supply an interaction component declaratively, not a presentation such as a sheet. Slotform chooses the presentation, mounts the component on activation and manages nesting and dismissal outside the button. The interaction owns its state, reads, submission and success feedback. Opening it does not mean submission succeeded. Lazy loading is independent.

Importance and recommendation are independent of each other and of destructive intent. Require stable identity in action collections, not on standalone actions. Slotform supplies identity for actions it owns.

Use a primary flag, not an importance scale. Inline actions belong to text composition, provided it supports the full action lifecycle. The underlying operation owns retry safety. Unknown operations do not get direct retry.

Standalone commands and forms use typed mutations. A deliberate press is one submission under an opaque id: equal requests are distinct, and nothing is sent again from a cache. Resolve every term before the review, and withdraw the review when the caller, scope, subject, input, permission or availability changes. Writes of one caller leave in the order they were pressed; stopping work does not wait behind them. A write that depends on one whose outcome is not known is held, says why and can be discarded, until evidence settles the first; unrelated writes leave. Never infer permission to replay a callback from a failure inside it.

## Action labels and icons

Consumers describe what an action does and its role. Slotform derives presentation from placement, importance, visual hierarchy and available space. Icon familiarity is secondary.

Keep visible labels for decisions, menu items and consequential standalone actions. Toolbar utilities and repeated row actions can use icons alone with accessible names. Use text within prose. The same action can look different in different hosts.

## Adaptive presentation

Applications describe the purpose, subject, available actions and content once. Slotform chooses the presentation from the usable space in the current host, including changes to text size, keyboard and neighboring panels. Do not ask consumers for breakpoints, device branches, separate mobile components or synchronized copies of interaction state.

Adapt the presentation to the purpose. A destination keeps its navigation and return path. A contextual task can change its container. Controls can regroup and collections can show the same facts in a different arrangement. A canvas adapts its viewport without changing the chosen view. Do not turn every constrained interaction into a drawer.

Crossing a fit boundary in either direction must preserve the authorized subject, selection, reading position, focus, draft, validation and pending work. Keep one active interaction. Resizing cannot navigate, dismiss, submit, retry, grant access or change the reviewed terms. A real change in identity, membership or permission still takes effect.

A task is one identity in every presentation: its caller, scope, operation, subject and purpose. Another subject never inherits edits, a confirmation, pending work or a failure; edits that would be lost are asked about first, except where the caller itself is gone.

## Adaptive inspectors

The application supplies the selected subject and its inspection or editing task. Slotform docks the inspector on the right, leaving the workspace interactive, when both fit legibly. Otherwise present the same task in the standard modal drawer. Decide from available space, not device type. Do not require a separate mobile interaction.

Only the modal presentation makes the workspace inert. Close, Back and swipe dismissal respect the same protections for edits and pending work. Return focus to the inspected subject if it still exists.

## Adaptive toolbars

Slotform uses available space and the purpose of each control, not list position, to decide what stays visible. Keep the current scope discoverable and active filters apparent. Keep important actions directly accessible and move secondary actions into overflow as space narrows. Consumers do not choose a toolbar layout.

## Message composition

In a multiline message composer, Enter inserts a new line. Display Send and offer Ctrl+Enter or Command+Enter as its keyboard shortcut. Both invoke the same action with the same availability and pending state. During text composition, leave Enter to the input method and never send from the shortcut.

Use this behavior in every host. It does not depend on width, touch capability or a setting. It does not redefine Enter in ordinary form fields.

## Action availability

Consumers supply the reason an action cannot run. Slotform makes it accessible beside the control, in its form or in an accessible popover for a standalone icon. No visible action should silently ignore the user.

- Unavailable actions look disabled and expose their state and reason to assistive technology.
- When the user can resolve a block, keep the action focusable and explain what to do without executing it. The explanation must work with a keyboard and on touch, not just on hover.
- Pending actions keep focus, communicate progress and prevent repeat execution.

## Confirmation and recovery

Slotform owns recovery. Consumers supply only operation-specific facts the framework cannot derive. If required confirmation cannot be shown, explain why and do not run the action.

- Unknown outcome: offer a check of the same submission where the app records them, and otherwise say that it may have gone through. Never offer a blind retry.
- Confirmed refusal: return to the current action and apply its confirmation requirements again.
- Proven not to have run: offer immediate Retry. A transient error alone does not prove it.
- A read that failed after a write: ask that read again, never the write.
