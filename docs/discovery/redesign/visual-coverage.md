# What the component review covers

**Every current web component has a disposition below. A design is not an observed render.** Read the [shared visual direction](visual-direction.md) before the individual treatments. This reconciles the [earlier checklist](components.md) with the checkout, including parts that Stead never imports.

## What was missing

- The roster and example filenames cover different sets. See the [source path key](visual-direction.md). There are **35 web entries**, **34 component import paths** plus Toast via its library, **12 additional internal component directories** and **20 atom files**. Internal pieces must work in their hosts, not become more public choices. See `packages/ui-core/src/roster.ts:50`, `plugins/react-ui/package.json:44` and [inventory notes](layout-review.md#coverage-and-limits).
- Count the state names on each entry returned by the web roster, then union the keys of all examples **of that component**. The 31 example modules contain 183 example/state pairs, 24 with a play step. They label **98 of 158 distinct component/state pairs**. The generator rejects a file with an unknown component but does not check the reverse or compare states (`apps/showcase/.storybook/generate.ts:122`, `apps/showcase/.storybook/generate.ts:144`). Gallery inherits Image's states (`C/roster/gallery.ts:3`). A label is not a successful exercise. A missing label does not mean a state was never reached.
- The roster itself is a lower bound. Toast's failure and ordinary message both use rest (`A/roster/examples/toast.tsx:37`). Toolbar's tabs and active filters also live under rest (`A/roster/examples/toolbar.tsx:6`). Route-only, hosted, overlapping and transitional states need the same scrutiny as named examples. No extra public controls just to make the counts agree.
- The last column records direct import paths under each app's `src/app`, excluding isolated examples. It does not show transitive usage or prove that a person exercised the control. For the internal rows the last column names where to assess it instead. Dock, Waveform and Stages need purpose-built journeys before acceptance. Use a playlist with a failed seek and a bounded setup flow. Canvas and Thread also need isolated state coverage in addition to the existing Flow and Assistant routes.

### Decisions and editing

| Component | Roster | Tagged | Missing example labels | Direct app imports or internal host |
| --- | --- | --- | --- | --- |
| [button](visual-controls.md#button) | 6 | 3 | hover, focus, active | Showcase, Stead |
| [action-bar](visual-controls.md#action-bar) | 4 | 4 | None | Showcase, Stead |
| [toolbar](visual-controls.md#toolbar) | 1 | 1 | None | Showcase, Stead |
| [menu](visual-controls.md#menu) | Internal | None | Through host | Row, Pane and ActionBar overflow |
| [form](visual-controls.md#form) | 9 | 9 | None | Showcase, Stead |
| [form-field](visual-controls.md#form-field) | Internal | None | Through host | Standalone slider and hosted form refusal |
| [input](visual-controls.md#input) | 7 | 4 | hover, focus, disabled | Stead |
| [slider](visual-controls.md#slider) | 5 | 1 | hover, focus, active, disabled | Stead |
| [switch](visual-controls.md#switch) | 6 | 2 | hover, focus, active, disabled | Stead |
| [picker](visual-controls.md#picker) | 6 | 3 | hover, focus, active | Stead |
| [picker-list](visual-controls.md#picker-list) | 3 | 3 | None | Stead |
| [picker-segments](visual-controls.md#picker-segments) | 5 | 2 | hover, focus, active | Stead |
| [rules](visual-controls.md#rules) | 1 | 1 | None | Stead |

### Reading and comparing

| Component | Roster | Tagged | Missing example labels | Direct app imports or internal host |
| --- | --- | --- | --- | --- |
| [section](visual-collections.md#section) | 13 | 9 | hover, focus, active, more | Showcase, Stead |
| [row](visual-collections.md#row) | Internal | None | Through host | Section, Message and compact Table |
| [file-row](visual-collections.md#file-row) | Internal | None | Through host | Changed path in Section |
| [item-header](visual-collections.md#item-header) | Internal | None | Through host | Record inside Pane |
| [table](visual-collections.md#table) | 9 | 6 | hover, active, more | Showcase, Stead |
| [card](visual-collections.md#card) | 1 | 1 | None | Stead |
| [columns](visual-collections.md#columns) | 1 | 1 | None | Showcase |
| [stages](visual-collections.md#stages) | 2 | 2 | None | Neither |
| [step-count](visual-collections.md#step-count) | Internal | None | Through host | Gate during a bounded sequence |
| [stats](visual-collections.md#stats) | 3 | 3 | None | Showcase, Stead |
| [bar-chart](visual-collections.md#bar-chart) | 4 | 4 | None | Showcase, Stead |

### Content and conversation

| Component | Roster | Tagged | Missing example labels | Direct app imports or internal host |
| --- | --- | --- | --- | --- |
| [prose](visual-content.md#prose) | 2 | 2 | None | Showcase, Stead |
| [code](visual-content.md#code) | 5 | 2 | hover, focus, active | Showcase, Stead |
| [diff](visual-content.md#diff) | 4 | 4 | None | Showcase, Stead |
| [image](visual-content.md#image) | 6 | 3 | hover, focus, active | Stead |
| [gallery](visual-content.md#gallery) | 6 | 3 | hover, focus, active | Stead |
| [qr-code](visual-content.md#qr-code) | 2 | 2 | None | Stead |
| [dock](visual-content.md#dock) | 2 | None | rest, error | Neither |
| [waveform](visual-content.md#waveform) | 4 | None | rest, hover, focus, active | Neither |
| [message](visual-content.md#message) | Internal | None | Through host | Thread with content and attachments |
| [message-input](visual-content.md#message-input) | Internal | None | Through host | Thread with draft and failed submission |
| [thread](visual-content.md#thread) | 9 | None | rest, loading, empty, error, streaming, hover, focus, active, disabled | Showcase, Stead |
| [canvas](visual-content.md#canvas) | 5 | None | rest, selected, loading, empty, error | Showcase, Stead |

### Places and layers

| Component | Roster | Tagged | Missing example labels | Direct app imports or internal host |
| --- | --- | --- | --- | --- |
| [shell](visual-navigation.md#shell) | 5 | 1 | hover, focus, active, selected | Showcase, Stead |
| [pane](visual-navigation.md#pane) | 7 | 7 | None | Showcase, Stead |
| [gate](visual-navigation.md#gate) | 1 | 1 | None | Showcase, Stead |
| [sheet](visual-navigation.md#sheet) | 9 | 9 | None | Showcase, Stead |

### Information and feedback

| Component | Roster | Tagged | Missing example labels | Direct app imports or internal host |
| --- | --- | --- | --- | --- |
| [text](visual-feedback.md#text) | 1 | 1 | None | Showcase, Stead |
| [avatar](visual-feedback.md#avatar) | Internal | None | Through host | Sidebar identity, picker and leading row |
| [chip](visual-feedback.md#chip) | Internal | None | Through host | Active toolbar filter, file or message attachment |
| [count](visual-feedback.md#count) | Internal | None | Through host | Section heading, Canvas and record header |
| [banner](visual-feedback.md#banner) | 3 | 3 | None | Showcase, Stead |
| [toast](visual-feedback.md#toast) | 1 | 1 | None | Showcase, Stead |
| [missing](visual-feedback.md#missing) | Internal | None | Through host | Missing route inside or outside Pane |

## Include the pieces without entries

| Owner | What must remain visible and operable |
| --- | --- |
| [Controls](visual-controls.md) | Button glyph, treatment, anchor and blocked explanation across link, inline, menu, bar and submit. Checkbox atom in multi-selection, choice indicator in single selection. Confirm the same way after overflow. |
| [Collections](visual-collections.md) | Row badges, leading element, marks and Section's internal card. Show a selection and current record together. [Turn](visual-content.md#turn) is a rotating disclosure or sort glyph, not a message (`W/atoms/turn.tsx:10`). More must distinguish automatic loading, manual continuation, local retry and end, preserving the previous row (`W/lib/more.tsx:39`). |
| [Feedback](visual-feedback.md) | Avatar, chip, count, [icon](visual-feedback.md#icon), [spinner](visual-feedback.md#spinner) and the [status](visual-feedback.md#status) base, change and dot. Check differences without hue. Treat waiting text, number, identifier, missing part, empty frame and failed read in their parent, not as substitute content (`W/lib/region.tsx:10`, `W/lib/empty.tsx:35`, `W/lib/read.tsx:23`). |
| [Content](visual-content.md) | Waiting message and painted prose, inline code and attachments. A technical fragment can wrap without changing copied text. Adjacent metadata retains its grouping without stranded punctuation (`W/lib/code.tsx:53`, `W/lib/parts-line.tsx:6`). |
| [Navigation](visual-navigation.md) | App mark and wordmark, shell switcher and tree, tab trail, routes without a shell, missing destination, dock, scrim, popover and tooltip. Dialog and confirmation are layers, not a second focus system (`W/lib/lockup.tsx:8`, `W/lib/not-found.tsx:15`). |

## What counts as evidence

Use existing examples and the screens tool, not a parallel specimen system. At review time reconcile the **current** exports, roster, internal pieces and application hosts against this scope again. For each missing label above require a real way into the state in its example or named host, or remove an inapplicable claim from the roster with evidence. A simulated hover color does not prove pointer behavior. The [shared scenarios](visual-direction.md#review-in-context) apply to each applicable treatment in addition to the examples, not just to the entries with missing tags.

The current Foundations page derives a default theme separately, enumerates a subset of pairs, and manually assembles field states (`A/screens/foundations.tsx:32`, `A/screens/foundations.tsx:52`, `A/screens/foundations.tsx:85`). The viewer pins density on the document and does not restore it on unmount (`A/screens/view.tsx:48`, `A/screens/view.tsx:62`). Its pending helper clicks every descendant button (`A/screens/pending.tsx:8`). Use Foundations for token inspection with the active theme, not proof of actual control states. Isolate preview settings and target one deliberate action in a fixture. Never exercise an unknown command just to show a pending state.

For each host record actual theme, available size, input, data and state reached, including before and after the critical transition. A successful settle and an empty log do not prove contrast, usable focus or even absence of clipping (`plugins/screens/src/ui/checks.ts:196`, `plugins/screens/src/ui/checks.ts:246`). A covered pointer target can be scrolled into position before activation. After a press with uncertain delivery, stop and inspect the resulting state rather than trying another activation (`plugins/screens/src/ui/press.ts:20`). Keep mechanical failures separate from the owner's judgment of reading order, hierarchy and emphasis. Native, hardware, assistive technology and the redesigned renders need separate evidence.
