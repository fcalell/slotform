# Glossary

Package guides describe the installed API.

## Framework

- **Slotform**: The framework this repository builds: the plugins, the CLI and the design system a consumer composes an app from. Written `slotform` in a command, a package name or a file name. Avoid: stack. [product](product.md)
- **plugin**: A self-contained contribution to an application with its own configuration and behavior.
- **consumer**: An application built on Slotform. Avoid: Slotform app.
- **`app`**: Identity shared across an application's plugins.
- **slot**: A typed, named value a plugin owns, which other plugins contribute to or derive from; the only way a value crosses from one plugin to another.
- **slot kind**: One of the four ways a slot combines what it is given: `list`, `map`, `value` or `derived`.
- **`list` slot**: A slot whose contributions are concatenated into one list.
- **`map` slot**: A slot whose contributions are merged by key, a duplicate key being an error unless the slot declares how to merge it.
- **`value` slot**: A slot that takes one contribution in place of its seed.
- **`derived` slot**: A slot computed from other slots, which takes no contribution.
- **slot graph**: The dependencies between slots that determine resolution order. Avoid: event lifecycle, hooks.
- **slot catalog**: The inventory of slots and the kinds of values each accepts.
- **contribution**: A value one plugin pushes into another plugin's slot; a contribution that gives nothing is skipped.
- **derivation**: A slot's value computed from other slots it names as inputs.
- **spec type**: A shape a slot's payload carries, such as a file to scaffold or an AST node.
- **`requires`**: Which other plugins must be present, not their order.
- **deploy target**: The plugin that runs the worker in dev and deploys it: the `cloudflare` or `node` plugin. Avoid: server target.
- **worker**: The server program Slotform generates from what the plugins contribute, run by the deploy target.
- **`.slotform/`**: The directory of a consumer that holds every generated file; nothing in it is edited by hand.
- **generate**: Derive the application's files from its configuration and source.
- **artifact**: A file `generate` writes from a slot's value.
- **process entry**: The file a process starts from. Avoid: entry alone, entry point.
- **guide page**: A page a package ships under `guide/` on how a consumer builds on Slotform, read at the version the consumer installs.
- **guide index**: The list of guide pages available to a consumer and when to consult each.
- **shortfall**: A missing framework capability that blocks a consumer.
- **version rule**: All public Slotform packages share one release version.
- **required peer**: A dependency the consuming app must provide. Avoid: hard peer.
- **linked app**: A consumer using packages from a local Slotform checkout. Avoid: linked consumer, link mode.
- **release check**: Verification of packaged consumers without publishing.

## Data and server

- **operation**: A query or mutation independent of how it is called. Avoid: a second contract alongside the query or mutation.
- **query**: An operation that observes data without changing it.
- **mutation**: An operation that can change state or cause an external effect.
- **repeatability**: Whether repeating the same operation with the same input and scope is safe. Avoid: transient error.
- **action**: An intention to navigate, execute a command or open an interaction. Avoid: button.
- **interaction**: A task with its own state, distinct from the surface that presents it. Avoid: sheet.

- **operation**: One business result, defined once with `query(config)` or `mutation(config)` and run by every adapter (client, CLI, MCP, direct call). A query reads; a mutation changes state, starts work, issues a credential or records evidence. Avoid: procedure, endpoint.
- **outcome**: What every adapter answers for an operation: done, decision, refused with a reason, failed, applied or unknown.
- **client**: The consumer's typed access to available operations.
- **wire contract**: The data and conventions shared by a server and its clients.
- **update wall**: An app-owned screen asking the owner to update an outdated phone build before continuing. Avoid: upgrade screen.
- **entity**: A name for a piece of state an operation reads or writes: a table, or state outside any table that the consumer names.
- **reads / writes**: The entities an operation declares it reads and writes, which drive cache invalidation.
- **cache invalidation**: Marking a result as no longer current when a dependency changes.
- **chosen**: The rows a person has ticked in a `Table`, which its chosen bar acts on and which an api mutation takes as ids or as a where. Avoid: selection, which is a read's typed path.
- **keyset segment**: One statement of a cursor page: the rows after the cursor up to the next null boundary of a nullable order column.
- **scope**: A tenancy tier an operation runs inside, such as an organization or a project, whose id the operation takes in its input.
- **tier**: One step of a tenancy, from the organization down through each scope a consumer declares. Avoid: level.
- **scope boundary**: The point in navigation that establishes the active scope for nested calls.
- **scope key**: The input key a scoped operation takes its scope's id under (`organizationId`, `projectId`). [the route scopes the client](architecture.md#scope-and-reads)
- **command steps**: The ordered roots a CLI command resolves, one row per command. Avoid: operation, which is an API call.
- **tenancy**: The relationship between an organization, its nested scopes and their members.
- **access control**: The consumer's statements of which roles may take which actions on which resources in an organization.
- **ability**: What the caller may do, built from its org rules and an optional record layer, and asked with `can`.
- **org rules**: The caller's rules in one organization, from its role there, read as an ambient read.
- **session**: The signed-in caller of a request. A device key and an MCP access token stand in for one.
- **device key**: A key that lets a headless machine act as a user with no browser sign-in.
- **local origin**: A local-dev hostname the worker trusts as an origin in dev.
- **refusal**: A rejection the server worded for the viewer, drawn where the act that caused it stands.
- **background handler**: Consumer code the worker runs outside a request: a scheduled job or a queue consumer.
- **job context**: The plugin context of work no request started (a queue batch, a cron event, a node service's call): `env` and what the plugins provide, with no request and no caller. Avoid: background context.
- **push**: How local dev applies the schema: written straight into the local database, with no migration.
- **deploy check**: A check a deploy runs before it builds or migrates, which stops it on a placeholder database id, an unmarked destructive migration or schema drift.
- **seed**: The data a consumer declares for its database, written idempotently.
- **main listener**: The node server's listener for the app's own origins: it admits the Host of one of them or the bound address.
- **further listener**: A named node listener beside the main one, admitting the Host of the origin its `originVar` env var holds.
- **boot task**: A prerequisite for starting a server's services. Avoid: bundle entry, startup hook.

## Design system

### Contract

- **design contract**: The common vocabulary, values and behavior that define the design system.
- **sharing line**: The boundary between reusable UI behavior and platform-specific rendering.
- **overlay**: Classes a plugin composes over a shared class set for what differs by platform or by interaction state: display, alignment, position, hover and focus.
- **token**: One named value of the contract (a colour, a size, a space, a radius) that a part draws by its role. A consumer never sets one.
- **knob**: A product choice that sets the intent from which related visual values are derived. Avoid: individual token.
- **theme**: The app's visual choices and initial mode.
- **mode**: Light or dark.
- **mode script**: The choice of light or dark mode before the first paint.
- **contrast floor**: The least contrast a text ink holds on the hardest ground it stands on, in both modes. [voice](../packages/ui-core/guide/voice.md#floors)
- **density**: The set of type, spacing and sizes a screen draws in, `desktop` or `touch`, decided by the pointer and the width, never by a knob.
- **density rule**: The conditions that select a screen density.
- **type role**: A named text style (body, title, meta and the rest) carrying its size, ink and family; the only way a part sets type.
- **measure**: A width counted in characters, which follows the type it is read in.
- **unit width**: A width counted in the spacing base, which the font cannot shift.
- **canon**: The binding names every component shares: one name per concept, composed regions as descriptors, no style props, icons by name.
- **descriptor**: A composed region given as typed data (an act, a row, a status, a fact), which the component that owns it draws.
- **roster**: The catalog of components and their supported presentation states.
- **roster entry**: One component's line in the roster.
- **component**: A piece of the roster a consumer writes into a screen tree: a container, a Section, a Table, a Form, a control, a figure, a picture or a text. [a component is public when a consumer places it](architecture.md#ui-ownership)
- **atom**: A component of the roster's `atom` layer, which other components draw by composing it.
- **molecule**: A component composed of atoms and descriptors that draws its own class sets.
- **part**: A piece a component draws from its data (a row, a mark, an act, a field), with no roster entry and no public export of its own. [a component is public when a consumer places it](architecture.md#ui-ownership)
- **matrix**: A component's presentation choices organized by axis.
- **axis**: One dimension of a matrix, what a component is given (act, fit, checked, error).
- **class set**: One entry of a matrix, or a single named constant: the platform-invariant classes a part draws. Avoid: cell, which is a Table's field.
- **variant**: A component's pick of one value per axis of its matrix.
- **tone**: The one vocabulary of state a status, a banner and a toast name.
- **status**: A work state drawn as its tone's mark beside its word, the same everywhere it stands.
- **chip**: A data value's tag, an outlined pill with a dot in its family's hue.
- **fact**: One thing a list says of a thing, in the order given: words, a status, a chip, a warning or a boolean mark.
- **quiet mark**: A boolean mark whose words are not drawn (`words: false`): its glyph stands in the row's end group, named by its label, and it is no badge.
- **badge**: The box one fact draws in, which never breaks inside and is cut with an ellipsis past its line; a sentence is never a badge. [facts](../packages/ui-core/guide/facts.md#a-fact-is-a-badge-a-sentence-is-text)
- **lock**: Why a row cannot change here, drawn as a badge after its status; a locked row takes no act or open. [facts](../packages/ui-core/guide/facts.md#the-lock)
- **change mark**: The mark of where a record, row or field stands in a change set (added, changed, removed, unchanged, stale); a Form's field draws it against its first value. Avoid: dirty mark.
- **words**: Every word a component draws on its own, a closed typed object with English defaults that a consumer translates whole.
- **counted word**: A word drawn with a number, in a form for one and a form for any other count.
- **blank word**: A whole phrase with named places where values stand.
- **text run**: A piece of a part's text: plain words, a quoted name, a span of code or strong words. Avoid: run, on its own.
- **parts line**: One text of parts a middle dot apart, which never breaks at a separator: a message's provenance.
- **move**: One motion a component may make, named in its roster entry.
- **flow line**: A line of text that appears in flow (a blocked act's reason, a field's error, a notice): it fades in and pushes what follows at once, and leaves at once.
- **block**: A box a change adds to or removes from the flow (a fold, a chip, a sheet, a row): it lands at once, and fades in only when it arrives on its own.
- **elevation**: One of the two shadow steps (`float`, `modal`), spent on lifted layers only. Avoid: level.
- **anchor screen**: The pinned screen of the anchor product a consumer's screen is stood beside and judged against.

### Layout

- **root container**: The layout container a page stands in whole: the `Shell` or the `Gate`. It hosts toasts, confirmations and the sheet outlet. Avoid: frame, which is the part that draws a read.
- **container**: A layout part that stands around the content of a page or a task and holds it in its column (a Shell, Gate, Pane or Sheet). Avoid: frame, which is the part that draws a read.
- **Shell**: The root container for signed-in pages and their navigation.
- **place**: A named destination in the Shell.
- **switched group**: A group of the sidebar whose places follow what its switcher shows; switching keeps the viewer on the same place under the new choice.
- **peek**: The sidebar floating over the page while it is hidden, shown by hovering the window's start edge.
- **branch**: A place with places under it, which opens and folds in the sidebar.
- **trail**: The places from the top of the Shell's tree down to the current place, which a Pane's bar draws before its title and a sidebar draws as the current place's path. Avoid: breadcrumb, except as the word that names the trail's landmark; path, which is a route's pathname.
- **Gate**: The root container of a page outside the Shell (a sign-in, a consent step): one centred column holding the step.
- **Panes**: What the Shell's column holds: a row of at most two Panes, the place's own and a record's.
- **region**: A part of a component that a prop fills, such as a table row's `id`, `href` and `change` or a glyph region the theme paints. Avoid: slot, which is a plugin graph term.
- **lockup**: The app's icon, name and drawn logo, which the Shell and the Gate draw from one provider.
- **Pane**: A column of the Panes, the place's own or a record's: a bar, a body that scrolls and an optional foot.
- **foot**: The region docked under a body: a Pane's field, chosen bar or docked sheet, or the Shell's dock.
- **Sheet**: A layer that holds a task (a form, a decision, an acknowledgement); a record is read in its Pane, never in a Sheet. Avoid: modal, dialog.
- **Section**: A titled part of a Pane's body: a heading over either its parts or a row list.
- **row list**: A Section's body when it is given rows: the rows on one card, a hairline between them.
- **collection**: A component that takes rows as data and draws them: a Section's row list, a `Table`, a `PickerList`.
- **Picker**: The menu pick of one option or several: a trigger that opens the options in a popover, a sheet on touch. Avoid: select, dropdown.
- **PickerList**: The options standing in the page as rows, a radio per option for one choice, a check per option for several.
- **PickerSegments**: A view switch over a few choices in one row, one chosen. Not a place's tabs, which a `Toolbar` draws from its `tabs`.
- **windowed collection**: A collection that mounts only the rows standing near the view. Not the `window` read kind, which is how a read loads its rows. Avoid: virtualized.
- **comparison**: A `Table` whose cells hold a value per column: the leading column names the fact and a column follows for each compared thing.
- **level**: A chart figure that swings around a value (a reading each hour, a share), drawn on an axis around its readings, never from zero.
- **row**: One box on a sheet, whatever it holds, with one form everywhere: a leading region, a text group and an end group. A row is a descriptor, never a component.
- **text group**: The title or label of a row over its description or facts line.
- **end group**: What stands at a row's end, a line centred on the row.
- **card**: The surface inside a hairline edge at the card radius.
- **column class set**: A measure-wide column that keeps a field at the reading width inside a wider region.
- **overflow rule**: How a host decides which controls fit and which move into a menu.
- **more menu**: The menu the acts that do not stand fold into.

### Reads

- **read**: The existing handle for observing a query. Use Query in the new contract.
- **read kind**: How a read's query behaves: a plain `query`, `pages` that load on demand, a `window` over a total, or a `stream` that stays fetching while it writes.
- **selection**: A value derived from one or more queries. Avoid: chosen rows.
- **selection read**: A query that counts the members one named mutation may act on under a filter, which a "select all" reviews. Avoid: membership.
- **snapshot**: The server's token for the members a selection read counted, sent back with the choice so a changed set is refused.
- **datum**: A value a part takes that is either a constant or a selection. [rows are data](architecture.md#ui-ownership)
- **leaf**: A part that subscribes to a selection, paints it while its reads wait and draws it once they land.
- **frame**: A part that draws the shape of its reads (a Pane, Section, Sheet or Form, and every collection that draws its own failure).
- **frame shape**: What a frame's reads are at a moment: `ready`, `waiting`, `still`, `empty`, `failed` or `missing`.
- **hold**: A frame's claim on one read, the one whose busy mark and stale and paused line it draws; holds change no frame's shape.
- **painter**: A leaf that draws a read.
- **holder**: A frame, or a leaf that draws a read's failure itself.
- **ambient read**: A read no frame holds by design (the org rules), whose failure leaves what it gates painted and inert.
- **stand-in**: The value standing for data not yet there, shaped by nothing, that a selector runs over while its read waits. Avoid: placeholder, which is an input's hint prop.
- **paint**: What a part draws while its data is not here; a part so drawn is painted.
- **paint shape**: One of the three ways a part paints: `glyphs`, `box` or `control`.
- **more row**: A collection's last row over a read that pages, pressed to load the next page.
- **port**: What the read hooks and the components ask of the binding that runs the reads.

### Acts

- **act**: The current action descriptor for a host such as a menu or button.
- **attempt**: One execution started by an action, until its outcome is known.
- **submission**: One deliberate send of a mutation, under an opaque id of its own; pressing again is another.
- **task**: What an open form or sheet is about: its caller, scope, operation, subject and purpose. Its edits, review and failure belong to it alone.
- **generation**: One uninterrupted hold of authority by a caller. Losing it, or signing in again, starts another.
- **link act**: An act that goes to a route and runs nothing, so it never pends.
- **icon act**: An act drawn as its icon alone, its label its accessible name.
- **function act**: An act that must run or pend over the surface it stands on (a sheet's submit, an input's act), so it never takes a link act. [links](../packages/ui-core/guide/links.md#acts-that-stay-functions)
- **inert**: Drawn in its disabled form and ignoring the press, while still focusable.
- **pending**: An act whose attempt has not settled.
- **blocked**: An act that cannot run, with a reason it shows once pressed or once its form is touched.
- **reason host**: A component that keeps its row still and draws a blocked act's reason on a line of its own.
- **touched**: A Form or Sheet once a field inside it has taken input.
- **rejection**: An attempt that failed, drawn by the host that ran it unless its sentences already stand where they belong.
- **decision queue**: The queue of confirmations a root container draws one at a time as a Sheet.
- **sheet outlet**: The part of a root container that draws every sheet an act opened, in the order they opened.
- **ActSheet**: The Sheet an act opens, drawn by a component of the app's that the act names with the ids it needs; its state and its reads are its own.
- **save**: A control keeping its new value through a promise until the value's reads refresh, and falling back to the datum when it fails.
- **commit moment**: When a typing control's value is final: leaving the field, or Enter on one line, having changed it.
- **Form**: A component made from the mutation it submits and its field labels; its fields, controls and checks are derived from the mutation's input schema.
- **leave**: The question a Form asks when a viewer leaves it edited: discard the edit or keep editing.
- **ActionBar**: The row of acts that closes a form, a Sheet or a decision, or applies to the chosen rows.
- **drag**: A row carrying what it moves to a place or a row that takes it, given as data on both ends.
- **reorder**: A collection moving one of its rows to a new position.
- **edge band**: The strip inside a scroller's or a pane's edge where a drag carries it, faster the deeper the pointer stands.
- **edge pan**: A canvas's view panning toward the edge band a drag stands in.
- **place wins**: A canvas opening on a chosen node keeps the node's place where no pan also leaves every other node whole at the pane's start and clear of the zoom stack.
- **track**: A record that plays, given as a descriptor.
- **dock**: The player's bar an app mounts in the Shell's foot.

## Screens and checks

- **check**: The repository's type, lint and comment checks. Avoid: gate.
- **showcase**: The in-repository consumer that demonstrates and exercises web components.
- **story**: One Storybook entry: a screen in a state, or an example in a state.
- **example**: One composition a consumer writes for a roster component, drawn once per state it can take. A state only a press reaches carries the press as a Storybook `play`. Avoid: scene.
- **topic page**: A guide page that holds the props of one group of components (a platform's `containers.md`, `controls.md`, `forms.md`), each component's props on one such page. Avoid: reference page.
- **choosing rule**: A rule in a platform's `rules.md` that says which component or form a screen takes, and when; the props it names live on the topic page. Avoid: usage rule.
- **face page**: One of ui-core's `face-*.md` guide pages, each holding the look decisions of one part of the face (the shell, rows, type, motion); `voice.md` indexes them. Avoid: style page.
- **screens workbench**: The Storybook host the `screens` plugin runs that serves every route of an app in each state its queries can take, from fixtures, with no backend.
- **fixture**: A typed answer the workbench gives an operation or another worker endpoint (an app's own Better Auth plugin's), plus the example route params and search a screen is drawn at.
- **state**: One of the forms the workbench forces a screen's reads into: data, loading, error, not found or empty.
- **container route**: A route the api and auth plugins serve for the app's container (the scope lookup, the caller's rules), which answers from its fixture in every state.
- **session read**: The read of the signed-in session, which answers data in every state, since the auth guard hangs on it.
- **test run**: `slotform screens test`, which opens each screen in every state and fails it on a thrown error, a console error or a call no fixture answers. Avoid: screen run.
- **changed run**: A test run narrowed to the screens a diff reaches.
- **shoot**: `slotform screens shoot`, screenshots of chosen screens judged by the test run's own page checks.
- **shared browser**: The one Chrome every screens command on the machine uses.
