# One visual system across the roster

**Give the reader a subject, a decision and a way back.** Most of a screen should read like a well arranged document. Give the parts that can change something a recognizable shape. Removing borders must never mean guessing where to press.

This is a proposal for the [integrated review](../../roadmaps/redesign.md), not a new theme API. [Agreed foundations](../../design/actions.md) settle typography, icon family, density and action intent. The [installed look](../../../packages/ui-core/guide/voice.md) describes the baseline. [Coverage by component and state](visual-coverage.md) distinguishes design coverage, source findings and missing evidence.

[Decisions and editing](visual-controls.md) · [Reading and comparing](visual-collections.md) · [Places and layers](visual-navigation.md) · [Information and feedback](visual-feedback.md) · [Content and conversation](visual-content.md)

Source prefixes throughout this review: C is Slotform `packages/ui-core/src`, W is Slotform `plugins/react-ui/src/ui`, A is Slotform `apps/showcase/src`, S is Stead `packages/server/src`.

## What to take from the studies

| Evidence | Decision and reason |
| --- | --- |
| Quiet Precision Home, Colour | Keep the reading order: the question, its recommendation and alternative, then Today. The initial Home image used a tinted mark, separators and older navigation. Do not copy those into every host. Graphite is Stead's pairing, not the framework default. |
| Typography, blind face comparison, Icons | Use the chosen human face, technical mono and native Lucide stroke. The early density and font studies vary more than the chosen scale. Do not keep a runtime control for each experiment. |
| Geometry and Surfaces | Use the Hybrid organization. Flat loses the limits of an independent task. Contained and Layered make scanning a list feel like stepping through separate decisions. Give the Lisbon decision and message entry their own surfaces. Leave Today open. In settings, group fields for one commitment together without putting each row on a card. |
| Actions, Links, Toolbars and Recovery | Keep the actual choice, not its position, when a label wraps, the command moves or a reply fails. Use visible words for consequences. A simulated confirmation or a changing label does not prove delivery. |
| Composer, Branched briefing, Invoice and Freeform studio | Keep selection beside its explanation when space permits. Keep author-defined logic, not the preset. The canvas has to work with missing layout, duplicate names, deep nesting and enlarged labels, not just the short sample. |

## Shape and rhythm

**Neutral default:** quiet near-neutral page, dark ink, and a dark principal action with light text. Reverse the lightness relationship in dark mode. Allow a supplied brand to replace the accent pair, not the reading order or semantic colors. Default to soft corners, subtle trim on distinct surfaces, shadows only on overlays. **Stead:** Graphite, rounded, no decorative trim, shadows only on overlays. No component needs to know which app selected the treatment.

The examples below are proposed reference measurements in CSS pixels at default zoom, not fixed boxes or consumer options. Derive related measures from the common scale. Text enlargement, a script needing taller metrics or longer content grows the box. Never shrink words to meet an example.

| Role | Reference | How it reads |
| --- | --- | --- |
| Page statement | 32/38, 680; 26/32 in a small measure | One short lead, not every pane title. Allow wrapping. |
| Decision or record | 20/26, 680 | Name the subject before its status. Use sentence case. |
| Section and body | 16/25, 650 and 500 | Same baseline, weight separates headings from text. Aim near 57 characters for prose. |
| Controls and metadata | 14/21, 650 and 500; editable text at body size | Use tabular numerals for comparable readings. Keep money, times, ages and dates in Plus Jakarta Sans. |
| Technical text | 14/21, regular IBM Plex Mono | Exact code, paths, identifiers and technical output, not every figure or status. |
| Symbol and target | 16 inline, 20 ordinary, 24 prominent; 44 minimum standalone control and coarse target | Keep the icon optically centered. Small fine-pointer utilities retain at least a 28 target. Inline prose links follow their text, never an overlapping invisible hit box. |
| Rhythm | 8 between related controls, 16 between content units, 26 between groups; 16 compact or 22 regular inset | One shared text start. Compress surrounding space or stack before clipping the subject, state, price or action. |
| Geometry | Soft 9 control / 16 panel; Rounded 16 / 26; Crisp 3 / 5 | Use the same treatment across related parts. Subtract the inset for nested corners. Cap curves to the available box. Round avatars and knobs intentionally, not every value. |

The default currently bundles Plex Sans, ships its fallback adjustments and estimates both faces at the same advance (`plugins/react-ui/src/node/fonts.ts:20`, `C/tokens.ts:637`, `C/scales.ts:87`). A font name change would leave the wrong files, fallback, weights, measurements and wrapping. Reconcile normal, italic, emphasis, fallback glyphs and cold font arrival with the same metrics used to measure columns and labels. Do not synthesize missing emphasis or leave an invisible label. Check fonts with accents, combining marks, non-Latin names and a long untranslated identifier. Preserve exact values when wrapping or copying. The existing base disables synthetic faces (`W/globals.css:41`).

**Fit is local.** Calculate the space left after navigation, dock, safe areas, scrollbars, keyboard and persistent actions. Use control and subject minimums, not presumed devices. Keep a split only if both sides can do their jobs. Drop hidden siblings from the minimum. Move secondary material, wrap or switch projection before cutting the main choice. In particular, changing the pointer must not recompose the screen. Today density follows both pointer and viewport and several breakpoints use estimated desktop text (`plugins/react-ui/src/density.ts:3`, `C/overflow.ts:36`, `plugins/react-ui/src/node/theme.ts:118`). Keep logical start and end independent of mixed-direction values. The inherited layout is left to right, not proof of mirrored support.

## Contrast is part of the shape

These are source calculations using relative luminance and the ratio in `C/oklch.ts:85`, not sampled pixels. The values come from Colour, Geometry, Surfaces and Freeform. Use these samples to judge Graphite, not as a second token file.

| Graphite sample | Light | Dark |
| --- | --- | --- |
| Page / task / well | #f7f7f7 / #ffffff / #ededee | #19191b / #242427 / #303034 |
| Body / secondary | #202124 / #5e6064 | #f1f1f2 / #b1b1b5 |
| Lowest body / secondary contrast on those grounds | 13.76 / 5.39 | 11.64 / 6.15 |
| Task against page / well against task | 1.07 / 1.17 | 1.13 / 1.18 |
| Freeform connector on page | #b5b5bc, 1.90 | #59595e, 2.52 |

**Keep the quiet grounds. Strengthen the information.** The weak contrast is fine for grouping but cannot locate an empty field, indicate selection or trace a branch. Use a functional edge for an otherwise ambiguous input, a check or explicit current mark, and strong directional lines with labeled endpoints. Do not turn decorative borders back on. On image and chart overlays, put text on a predictable opaque ground.

Retain the [visual floors](../../../packages/ui-core/guide/voice.md#floors) and require at least 4.5:1 for readable words, including reasons, and 3:1 for necessary non-text cues against their actual neighbors. Evaluate the final composited hover, pressed, checked, error and focused states, not just base pairs. If a custom brand fails, derive an accessible foreground and treatment, keeping decorative brand assets separate. Reject impossible combinations at theme resolution. Check forced colors using system text, marks, outlines and underlines without depending on shadows or fills.

**Regression risk from the new direction.** In the current default theme, light pending primary and danger fills against their foregrounds yield about 3.10 and 3.28. Today the label fades for a spinner (`W/components/button/base.tsx:87`, `W/components/button/base.tsx:142`, `C/tokens.ts:340`). Keeping the verb visible requires the text floor, not the spinner floor. The current light disabled ink against the group is about 2.60. Never put a reason or required value in that ink. Graphite also needs a dark foreground on its light action in dark mode, not the current fixed white on accent (`C/tokens.ts:389`). Derive these pairs centrally, including state fills, not per button.

## When states meet

| Situation | Shared behavior |
| --- | --- |
| Idle, unavailable or empty | No prerequisite, no permission, missing record, no results and first use are different messages. Never fake a value. Name the next permitted action at the affected region. |
| Hover, press, focus, selection, current | Hover is a wash. Press deepens it without shrinking the target. A visible focus ring follows the active target, inset when clipped. Selection carries a check or mark. Current carries a distinct positional cue. None replaces a refusal or warning. |
| Initial load or refresh | Reserve stable space without inventing text. Show neutral still placeholders only for a noticeable wait. Never scramble an identifier. Keep authorized previous results on a transient refresh failure with source time and stale label. Clear restricted material when permission or lifetime ends. |
| Pending or interrupted change | Lock the affected operation immediately, not the whole screen. Keep its verb, subject, draft and status visible through resize. Distinguish not sent, refused, confirmed, and unknown. Recover through the [same submission](data-review.md#one-submission-and-one-recovery-path). Never replace an uncertain command with Retry. |
| Offline, critical and waiting at once | Persistent connection status stays near the affected surface. The urgent consequence remains first. Suppress duplicate announcements, not independent problems. A stale permission is not authority to submit. |
| Motion | Show direct manipulation without lag. Use a short fade for an opening layer and continuity for a deliberate move. No entry cascade, resize animation, random characters or replay on virtual remount. With reduced motion or interruption, finish immediately without waiting for animation events. Provide still progress and words. |
| Leaving or changing scope | Restore the invoking target or the nearest meaningful survivor. Keep the same authorized selection and scroll anchor through resizing. On scope change invalidate incompatible choices and close obsolete overlays, including delayed results. Never move a pending operation to a substitute target. |

Do not treat delay, focus or the announcement as properties of a paint alone. Reduced timing tokens omit some loops and transforms, while swaps keep a timer (`C/emit.ts:121`, `W/lib/swap.tsx:49`). Changing system preferences mid-action must not strand the interface. System light or dark is the default, with an explicit viewer override and a way back to System. First paint, layers, browser controls, restored screens and the next open must agree. Avoid a dependency on writable storage (`plugins/react-ui/src/node/mode.ts:13`).

## Review in context

Apply the following to every relevant component and host in the [coverage table](visual-coverage.md). An internal part is judged in its parent. These are acceptance criteria for design and delivery, not claims that the new UI already exists.

- Compare a neutral app, the Graphite consumer and a distinctly branded app in both modes. Include no shadows, no trim, a brand near a warning hue and a brand near the background. Review hierarchy first without color. Change mode with an overlay open.
- Start at 320 and 390 CSS pixels, a narrow pane on a wide desktop, tablet split and 1920 desktop. Cross **each actual fit boundary** in both directions. Include fine and coarse pointers at the same size, short landscape, software keyboard, large text, 200% zoom and narrow reflow at 400%. No page-level sideways scrolling. Local inspection of intrinsically wide evidence must have a readable alternative.
- Drive the same named intent by keyboard and touch, with pointer cancellation, no hover, visible focus, screen reader, reduced motion and forced colors. Check meaningful order and accessible names after truncation, reordering and disclosure. Test empty, short, unbroken and expanded translated strings, duplicate subjects, delayed resources and simultaneous states.
- Show a cold start, a warm return, a late failure and loss of permission. Change width with a field edited, a selection held, a nested layer open or a submission in progress. Inspect focus, scroll, retained data and remounts, not just the final frame.

| Composition | What decides acceptance |
| --- | --- |
| Static page, local search and confirmation | No account, query provider or fake remote data. Real anchors work. A blocked icon has a readable reason. The same choice remains reachable without a shell. |
| Sign-in, Connect, Settings and Keys | One primary next step. Keep the destination and entered address through resend. Editing one setting does not submit its neighbor. A saved secret never appears in a placeholder, announcement or error. |
| Deploys, Releases, Tasks and Requests | Keep stage and active filters when controls collapse. Distinguish reading, opening, selecting and moving. An unchanged count cannot hide a changed membership. A sticky action must not cover the last row or keyboard focus. |
| Usage, Activity, Sprints and Projects | Show totals, units, limits, group labels and exact evidence without relying on pointer hover. Handle a failed optional reading without losing the useful ones. |
| Members, Domains, Logs and organization plan | Keep the affected identity and scope visible through filtering, quota checks, changed price, confirmation and refusal. Never silently accept a recommended permission. Technical output stays copyable. |
| Assistant, Flow and playback | Keep the draft and scroll position when a reply contains code. Keep branches inspectable when layout fails. Seeking cannot take over an editor's keys. Use an actual player host before claiming acceptance. |

**Example of a combined failure.** In the inherited phone capture for Verify domain the trail clips both names, the domain takes a full row with two badges and the code is already filled (`A/app/routes/_app/domains/verify.tsx:17`, line 35). In the proposed view, Back and the task fit above a wrapping domain, project and environment in words. Show the code source and field with a single Verify. Keep the DNS record reachable without losing entry or focus. A failed look-up leaves the code editable. Changing environment invalidates a code for the previous one. A prefilled sample is no evidence of paste, autofill, expiry or actual verification.

**Phone web is not a native component library.** Share intent, data lifetime, accessible names, action semantics and visual hierarchy. Let the platform own back gestures, text sizing, input, menus, focus, safe areas and assistive feedback. A platform label in the roster does not demonstrate a renderer. Validate sign-in, interrupted update and server switching on a separately packaged client as described in the [platform review](platform-review.md#what-should-own-the-work). Do not require a web or Stead-specific shell for these capabilities.
