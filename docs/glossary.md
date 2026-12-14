# Glossary

One definition per term the docs use as a defined word: what it is in a sentence or two, the words
to avoid for it, and a link to the page that owns it. How a thing is built lives on that page, never
here. A term means only what this page says; a page that uses a word in a second sense is a defect
to fix, and a new term enters this page in the change that introduces it.

## Framework

- **Slotform**: The framework this repository builds: the plugins, the CLI and the design system a
  consumer composes an app from. Written `slotform` in a command, a package name or a file name.
  Avoid: stack. [product](product.md)
- **plugin**: A self-contained feature unit built with `plugin()` that owns one domain: its config
  schema, its slots, its contributions, and optionally commands, callbacks and a worker runtime.
  architecture
- **consumer**: An app built on Slotform, configured by its `slotform.config.ts`. The showcase and the
  phone app in this repo are private consumers. Avoid: Slotform app.
  consumer project
- **`app`**: The config's top-level field for cross-cutting identity (`name`, `domain`), holding only
  values more than one plugin reads; anything one plugin's domain needs is that plugin's option.
  consumer project
- **slot**: A typed, named value a plugin owns, which other plugins contribute to or derive from;
  the only way a value crosses from one plugin to another. slot graph
- **slot kind**: One of the four ways a slot combines what it is given: `list`, `map`, `value` or
  `derived`. slot graph
- **`list` slot**: A slot whose contributions are concatenated into one list.
  slot graph
- **`map` slot**: A slot whose contributions are merged by key, a duplicate key being an error
  unless the slot declares how to merge it. slot graph
- **`value` slot**: A slot that takes one contribution in place of its seed.
  slot graph
- **`derived` slot**: A slot computed from other slots, which takes no contribution.
  slot graph
- **slot graph**: The set of every slot and the edges between them, resolved once per command; it is
  the framework's only coordination mechanism, and its data edges are the execution order.
  Avoid: event lifecycle, hooks. slot graph
- **slot catalog**: The registry of every first-party slot and the payload shapes they carry, one
  table per owning plugin. slot catalog
- **contribution**: A value one plugin pushes into another plugin's slot; a contribution that gives
  nothing is skipped. slot graph
- **derivation**: A slot's value computed from other slots it names as inputs.
  slot graph
- **spec type**: A shape a slot's payload carries, such as a file to scaffold or an AST node.
  slot catalog
- **`requires`**: A plugin's declaration that a sibling plugin, or exactly one of several, must be in
  the config. It says presence only and never sets order. slot graph
- **deploy target**: The plugin that runs the worker in dev and deploys it: the `cloudflare` or
  `node` plugin. Avoid: server target. architecture
- **worker**: The server program Slotform generates from what the plugins contribute, run by the deploy
  target. runtime
- **`.slotform/`**: The directory of a consumer that holds every generated file; nothing in it is edited
  by hand. consumer project
- **generate**: The command (`slotform generate`) that resolves every artifact, writes it under
  `.slotform/` and runs the hooks that follow; every other command runs it first.
  commands
- **artifact**: A file `generate` writes from a slot's value. codegen
- **process entry**: The file a process starts from: `cli.ts` for the CLI, the generated
  `.slotform/server.ts` for the Node server, a file a tool loads as its process's start. The one place
  that reads `process.env` and hands it down. Avoid: entry (alone), entry point.
  conventions
- **guide page**: A page a package ships under `guide/` on how a consumer builds on Slotform, read at the
  version the consumer installs. consumer project
- **guide index**: `.slotform/guide.md`, the list of every guide page of the consumer's plugins, each
  with the trigger that says when to open it. consumer project
- **shortfall**: A bug or missing feature a consumer cannot ship without, filed as an issue on Slotform and
  never worked around in the consumer. consumer project
- **version rule**: Every public Slotform package carries one version and is released together, and
  Slotform packages depend on each other by a caret of it. releasing
- **required peer**: A third-party peer of a Slotform package that `peerDependenciesMeta` does not mark
  optional; `slotform init` and `slotform add` write each one in the app's closure into its
  `dependencies`, and `slotform remove` drops one no package left requires. Avoid: hard peer.
  consumer project
- **linked app**: A consumer whose Slotform packages `slotform link` installed from a Slotform checkout, with
  its committed install files kept in its install root's `.slotform/link/` until `slotform unlink`; every app of that root is linked together. Avoid: linked consumer,
  link mode. consumer project
- **release check**: `pnpm release:check`, which packs every public package and proves the tarballs
  install and build in fresh consumers, publishing nothing. releasing
- **runbook**: A page under `procedures/` that holds manual steps the owner follows.
  [publishing](procedures/publishing.md)

## Data and server

- **procedure**: One typed endpoint of the API, built with the `procedure` factory in a route file,
  with its input, output, scope and the entities it reads and writes.
  api plugin
- **client**: The typed RPC client an app calls procedures through. api plugin
- **wire contract**: What travels between the worker and its clients: how a call is encoded, which
  calls go as GET, the entity headers and how not found is answered.
  api plugin
- **update wall**: The page a phone build below the version gate's floor draws in place of the whole
  app, which cannot be dismissed and links to the platform's store. Avoid: upgrade screen.
  native-ui plugin
- **entity**: A name for a piece of state a procedure reads or writes: a table, or state outside any
  table that the consumer names. api plugin
- **reads / writes**: The entities a procedure declares it reads and writes, which drive cache
  invalidation. api plugin
- **cache invalidation**: A read's answer refreshing on its own when a mutation that writes one of its
  entities succeeds. api plugin
- **chosen**: The rows a person has ticked in a `Table`, which its chosen bar acts on and which an api
  mutation takes as ids or as a where. Avoid: selection, which is a read's typed path.
  layout
- **keyset segment**: One statement of a cursor page: the rows after the cursor up to the next null
  boundary of a nullable order column. api plugin
- **scope**: A tenancy tier a procedure runs inside, such as an organization or a project, whose id
  the procedure takes in its input. api plugin
- **tier**: One step of a tenancy, from the organization down through each scope a consumer declares.
  Avoid: level. api plugin
- **scope boundary**: The point in a route's layout that resolves the URL's slug to scope ids and
  registers them, so every call beneath carries them with no code on the screen.
  [the route scopes the client](decisions/scoped-client.md)
- **scope key**: The input key a scoped procedure takes its scope's id under (`organizationId`,
  `projectId`). [the route scopes the client](decisions/scoped-client.md)
- **command steps**: The ordered roots a CLI command resolves, one row per command.
  Avoid: procedure, which is an API call. commands
- **tenancy**: The request context's capability that resolves a scope's chain of rows and the caller's
  membership, answering nothing where any part is absent. auth plugin
- **access control**: The consumer's statements of which roles may take which actions on which
  resources in an organization. auth plugin
- **ability**: What the caller may do, built from its org rules and an optional record layer, and
  asked with `can`. query plugin
- **org rules**: The caller's rules in one organization, from its role there, read as an ambient read.
  query plugin
- **session**: The signed-in caller of a request. A device key and an MCP access token stand in for
  one. auth plugin
- **device key**: A key that lets a headless machine act as a user with no browser sign-in.
  auth plugin
- **local origin**: A local-dev hostname the worker trusts as an origin in dev.
  api plugin
- **refusal**: A rejection the server worded for the viewer, drawn where the act that caused it
  stands. query plugin
- **background handler**: Consumer code the worker runs outside a request: a scheduled job or a queue
  consumer. runtime
- **job context**: The plugin context of work no request started (a queue batch, a cron event, a
  node service's call): `env` and what the plugins provide, with no request and no caller. Avoid:
  background context. runtime
- **push**: How local dev applies the schema: written straight into the local database, with no
  migration. db plugin
- **deploy check**: A check a deploy runs before it builds or migrates, which stops it on a placeholder
  database id, an unmarked destructive migration or schema drift. db plugin
- **seed**: The data a consumer declares for its database, written idempotently.
  db plugin
- **main listener**: The node server's listener for the app's own origins: it admits the Host of one
  of them or the bound address. node plugin
- **further listener**: A named node listener beside the main one, admitting the Host of the origin
  its `originVar` env var holds. node plugin
- **boot task**: Work a plugin gives the node server to finish before it starts its services and
  opens its port, outside dev: db's applies the committed migrations. Avoid: bundle entry, startup
  hook. node plugin

## Design system

### Contract

- **design contract**: What both UI plugins render from: tokens, motion, words, matrices and the
  roster, held as data in `@slotform/ui-core`.
  ui-core
- **sharing line**: The rule that decides what ui-core holds and what each plugin holds: what both
  platforms can take is ui-core's. ui-core
- **overlay**: Classes a plugin composes over a shared class set for what differs by platform or by
  interaction state: display, alignment, position, hover and focus.
  ui-core
- **token**: One named value of the contract (a colour, a size, a space, a radius) that a part draws by
  its role. A consumer never sets one. tokens
- **knob**: One of the six values a theme sets (`hue.accent`, `hue.cast`, `radius`, `fonts`, `size`,
  `defaultMode`); every token derives from them. tokens
- **theme**: The knobs and the starting mode an app gives both UI plugins.
  tokens
- **mode**: Light or dark. react-ui plugin
- **mode script**: The script that sets the mode before first paint, from the viewer's stored choice,
  else the theme's `defaultMode`, else the system preference.
  react-ui plugin
- **contrast floor**: The least contrast a text ink holds on the hardest ground it stands on, in both
  modes. [voice](../packages/ui-core/guide/voice.md#floors), tokens
- **density**: The set of type, spacing and sizes a screen draws in, `desktop` or `touch`, decided by
  the pointer and the width, never by a knob. tokens
- **density rule**: The one query that picks a screen's density: `desktop` where the primary pointer
  is fine and the viewport is at least `tablet` wide, `touch` everywhere else.
  react-ui plugin
- **type role**: A named text style (body, title, meta and the rest) carrying its size, ink and family;
  the only way a part sets type. tokens
- **measure**: A width counted in characters, which follows the type it is read in.
  tokens
- **unit width**: A width counted in the spacing base, which the font cannot shift.
  tokens
- **canon**: The binding names every component shares: one name per concept, composed regions as
  descriptors, no style props, icons by name. roster
- **descriptor**: A composed region given as typed data (an act, a row, a status, a fact), which the
  component that owns it draws. roster
- **roster**: The list, as data, of every component both UI plugins ship, with the props, class sets,
  tokens, moves and states of each. roster
- **roster entry**: One component's line in the roster. roster
- **component**: A piece of the roster a consumer writes into a screen tree: a container, a Section, a
  Table, a Form, a control, a figure, a picture or a text. [a component is public when a consumer places it](decisions/public-roster.md)
- **atom**: A component of the roster's `atom` layer, which other components draw by composing it.
  roster
- **molecule**: A component composed of atoms and descriptors that draws its own class sets.
  roster
- **part**: A piece a component draws from its data (a row, a mark, an act, a field), with no roster
  entry and no public export of its own. [a component is public when a consumer places it](decisions/public-roster.md)
- **matrix**: A component's table of class sets by axis, held as data both platforms read.
  roster
- **axis**: One dimension of a matrix, what a component is given (act, fit, checked, error).
  roster
- **class set**: One entry of a matrix, or a single named constant: the platform-invariant classes a part
  draws. Avoid: cell, which is a Table's field. roster
- **variant**: A component's pick of one value per axis of its matrix.
  roster
- **tone**: The one vocabulary of state a status, a banner and a toast name.
  roster
- **status**: A work state drawn as its tone's mark beside its word, the same everywhere it stands.
  roster
- **chip**: A data value's tag, an outlined pill with a dot in its family's hue.
  roster
- **fact**: One thing a list says of a thing, in the order given: words, a status, a chip, a warning or
  a boolean mark. roster
- **quiet mark**: A boolean mark whose words are not drawn (`words: false`): its glyph stands in the
  row's end group, named by its label, and it is no badge. roster
- **badge**: The box one fact draws in, which never breaks inside and is cut with an ellipsis past
  its line; a sentence is never a badge. [facts](../packages/ui-core/guide/facts.md#a-fact-is-a-badge-a-sentence-is-text)
- **lock**: Why a row cannot change here, drawn as a badge after its status; a locked row takes no
  act or open. [facts](../packages/ui-core/guide/facts.md#the-lock)
- **change mark**: The mark of where a record, row or field stands in a change set (added, changed,
  removed, unchanged, stale); a Form's field draws it against its first value. Avoid: dirty mark.
  roster
- **words**: Every word a component draws on its own, a closed typed object with English defaults that
  a consumer translates whole. words
- **counted word**: A word drawn with a number, in a form for one and a form for any other count.
  words
- **blank word**: A whole phrase with named places where values stand.
  words
- **text run**: A piece of a part's text: plain words, a quoted name, a span of code or strong words.
  Avoid: run, on its own. words
- **parts line**: One text of parts a middle dot apart, which never breaks at a separator: a
  message's provenance. react-ui plugin
- **move**: One motion a component may make, named in its roster entry.
  motion
- **flow line**: A line of text that appears in flow (a blocked act's reason, a field's error, a notice): it
  fades in and pushes what follows at once, and leaves at once.
  motion
- **block**: A box a change adds to or removes from the flow (a fold, a chip, a sheet, a row): it lands
  at once, and fades in only when it arrives on its own. motion
- **elevation**: One of the two shadow steps (`float`, `modal`), spent on lifted layers only.
  Avoid: level. tokens
- **anchor screen**: The pinned screen of the anchor product a consumer's screen is stood beside and
  judged against. consumer project

### Layout

- **root container**: The layout container a page stands in whole: the `Shell` or the `Gate`. It hosts toasts,
  confirmations and the sheet outlet. Avoid: frame, which is the part that draws a read. layout
- **container**: A layout part that stands around the content of a page or a task and holds it in its
  column (a Shell, Gate, Pane or Sheet). Avoid: frame, which is the part that draws a read.
  layout
- **Shell**: The root container of an app's signed-in pages: the sidebar on the desktop, a drawer of
  places on a touch screen, the tab bar on the phone, and a column that holds the current place. layout
- **place**: A destination the Shell lists: a route with its name and icon, on the sidebar and the tab
  bar. layout
- **switched group**: A group of the sidebar whose places follow what its switcher shows; switching
  keeps the viewer on the same place under the new choice. layout
- **peek**: The sidebar floating over the page while it is hidden, shown by hovering the window's
  start edge. layout
- **branch**: A place with places under it, which opens and folds in the sidebar.
  layout
- **trail**: The places from the top of the Shell's tree down to the current place, which a Pane's
  bar draws before its title and a sidebar draws as the current place's path. Avoid: breadcrumb,
  except as the word that names the trail's landmark; path, which is a route's pathname.
  layout
- **Gate**: The root container of a page outside the Shell (a sign-in, a consent step): one centred column
  holding the step. layout
- **Panes**: What the Shell's column holds: a row of at most two Panes, the place's own and a record's.
  layout
- **region**: A part of a component that a prop fills, such as a table row's `id`, `href` and `change`
  or a glyph region the theme paints. Avoid: slot, which is a plugin graph term.
  roster
- **lockup**: The app's icon, name and drawn logo, which the Shell and the Gate draw from one
  provider. react-ui
- **Pane**: A column of the Panes, the place's own or a record's: a bar, a body that scrolls and an
  optional foot. layout
- **foot**: The region docked under a body: a Pane's field, chosen bar or docked sheet, or the
  Shell's dock. layout
- **Sheet**: A layer that holds a task (a form, a decision, an acknowledgement); a record is read in
  its Pane, never in a Sheet. Avoid: modal, dialog. layout
- **Section**: A titled part of a Pane's body: a heading over either its parts or a row list.
  layout
- **row list**: A Section's body when it is given rows: the rows on one card, a hairline between
  them. layout
- **collection**: A component that takes rows as data and draws them: a Section's row list, a `Table`, a
  `PickerList`. components
- **Picker**: The menu pick of one option or several: a trigger that opens the options in a popover,
  a sheet on touch. Avoid: select, dropdown. components
- **PickerList**: The options standing in the page as rows, a radio per option for one choice, a check
  per option for several. components
- **PickerSegments**: A view switch over a few choices in one row, one chosen. Not a place's tabs,
  which a `Toolbar` draws from its `tabs`. components
- **windowed collection**: A collection that mounts only the rows standing near the view. Not the
  `window` read kind, which is how a read loads its rows. Avoid: virtualized.
  components
- **comparison**: A `Table` whose cells hold a value per column: the leading column names the fact
  and a column follows for each compared thing. components
- **level**: A chart figure that swings around a value (a reading each hour, a share), drawn on an
  axis around its readings, never from zero. components
- **row**: One box on a sheet, whatever it holds, with one form everywhere: a leading region, a text
  group and an end group. A row is a descriptor, never a component. layout
- **text group**: The title or label of a row over its description or facts line.
  layout
- **end group**: What stands at a row's end, a line centred on the row.
  layout
- **card**: The surface inside a hairline edge at the card radius.
  layout
- **column class set**: A measure-wide column that keeps a field at the reading width inside a wider
  region. layout
- **overflow rule**: A rule that decides a part's form from its structure, never from a measure of its
  content; for acts, the first stands and the rest go into the more menu.
  layout
- **more menu**: The menu the acts that do not stand fold into. ui-core

### Reads

- **read**: A handle on one query by its key, plus how its failure reads as not found.
  reads
- **read kind**: How a read's query behaves: a plain `query`, `pages` that load on demand, a `window`
  over a total, or a `stream` that stays fetching while it writes. reads
- **selection**: A pick from one read or several, which a part draws.
  reads
- **datum**: A value a part takes that is either a constant or a selection.
  [rows are data](decisions/rows-are-data.md)
- **leaf**: A part that subscribes to a selection, paints it while its reads wait and draws it once
  they land. reads
- **frame**: A part that draws the shape of its reads (a Pane, Section, Sheet or Form, and every
  collection that draws its own failure). reads
- **frame shape**: What a frame's reads are at a moment: `ready`, `waiting`, `still`, `empty`, `failed`
  or `missing`. reads
- **hold**: A frame's claim on one read, the one whose busy mark and stale and paused line it draws;
  holds change no frame's shape. reads
- **painter**: A leaf that draws a read. reads
- **holder**: A frame, or a leaf that draws a read's failure itself.
  reads
- **ambient read**: A read no frame holds by design (the org rules), whose failure leaves what it gates
  painted and inert. query plugin
- **stand-in**: The value standing for data not yet there, shaped by nothing, that a selector runs over
  while its read waits. Avoid: placeholder, which is an input's hint prop. reads
- **paint**: What a part draws while its data is not here; a part so drawn is painted.
  reads
- **paint shape**: One of the three ways a part paints: `glyphs`, `box` or `control`.
  reads
- **more row**: A collection's last row over a read that pages, pressed to load the next page.
  reads
- **port**: What the read hooks and the components ask of the binding that runs the reads.
  reads

### Acts

- **act**: A press that starts an attempt: a labelled act, an icon act or a link act, given as data with
  what happens around it. acts
- **attempt**: The work an act starts, from its press until what it returned settles. Avoid: run, which
  is a piece of text.
  acts
- **link act**: An act that goes to a route and runs nothing, so it never pends.
  acts
- **icon act**: An act drawn as its icon alone, its label its accessible name.
  acts
- **function act**: An act that must run or pend over the surface it stands on (a sheet's submit,
  an input's act), so it never takes a link act. [links](../packages/ui-core/guide/links.md#acts-that-stay-functions)
- **inert**: Drawn in its disabled form and ignoring the press, while still focusable.
  acts
- **pending**: An act whose attempt has not settled. acts
- **blocked**: An act that cannot run, with a reason it shows once pressed or once its form is touched.
  acts
- **reason host**: A component that keeps its row still and draws a blocked act's reason on a line of
  its own. acts
- **touched**: A Form or Sheet once a field inside it has taken input.
  acts
- **rejection**: An attempt that failed, drawn by the host that ran it unless its sentences already stand
  where they belong. acts
- **decision queue**: The queue of confirmations a root container draws one at a time as a Sheet.
  acts
- **sheet outlet**: The part of a root container that draws every sheet an act opened, in the order they opened.
  acts
- **ActSheet**: The Sheet an act opens, drawn by a component of the app's that the act names with the
  ids it needs; its state and its reads are its own. acts
- **save**: A control keeping its new value through a promise until the value's reads refresh, and
  falling back to the datum when it fails. acts
- **commit moment**: When a typing control's value is final: leaving the field, or Enter on one line,
  having changed it. acts
- **Form**: A component made from the procedure it submits and its field labels; its fields, controls
  and checks are derived from the procedure's input schema. acts
- **leave**: The question a Form asks when a viewer leaves it edited: discard the edit or keep
  editing. acts
- **ActionBar**: The row of acts that closes a form, a Sheet or a decision, or applies to the chosen
  rows. acts
- **drag**: A row carrying what it moves to a place or a row that takes it, given as data on both ends.
  drag
- **reorder**: A collection moving one of its rows to a new position.
  drag
  drag
- **edge band**: The strip inside a scroller's or a pane's edge where a drag carries it, faster the
  deeper the pointer stands. drag
- **edge pan**: A canvas's view panning toward the edge band a drag stands in.
  react-ui plugin
- **place wins**: A canvas opening on a chosen node keeps the node's place where no pan also leaves every
  other node whole at the pane's start and clear of the zoom stack. react-ui plugin
- **track**: A record that plays, given as a descriptor. sound
- **dock**: The player's bar an app mounts in the Shell's foot. sound

## Screens and checks

- **check**: `pnpm check`, the repo's per-change check: type-check, Biome and the comment check, writing nothing.
  A change is complete only once it passes. Avoid: gate. conventions
- **showcase**: The private consumer in `apps/showcase` that shows the web components, holds the roster
  examples and is the first user of the screens workbench. showcase
- **story**: One Storybook entry: a screen in a state, or an example in a state.
  showcase
- **example**: One composition a consumer writes for a roster component, drawn once per state it can take. A state only a press reaches carries the press as a Storybook `play`. Avoid: scene.
  showcase
- **topic page**: A guide page that holds the props of one group of components (a platform's `containers.md`, `controls.md`, `forms.md`), each component's props on one such page. Avoid: reference page.
  consumer project
- **choosing rule**: A rule in a platform's `rules.md` that says which component or form a screen takes, and when; the props it names live on the topic page. Avoid: usage rule.
  consumer project
- **face page**: One of ui-core's `face-*.md` guide pages, each holding the look decisions of one part of the face (the shell, rows, type, motion); `voice.md` indexes them. Avoid: style page.
  showcase
- **screens workbench**: The Storybook host the `screens` plugin runs that serves every route of an app in
  each state its queries can take, from fixtures, with no backend. showcase
- **fixture**: A typed answer the workbench gives a procedure or another worker endpoint (an app's own
  Better Auth plugin's), plus the example route params and search a screen is drawn at. screens plugin
- **state**: One of the forms the workbench forces a screen's reads into: data, loading, error, not
  found or empty. screens plugin
- **container route**: A route the api and auth plugins serve for the app's container (the scope lookup, the
  caller's rules), which answers from its fixture in every state.
  screens plugin
- **session read**: The read of the signed-in session, which answers data in every state, since the
  auth guard hangs on it. screens plugin
- **test run**: `slotform screens test`, which opens each screen in every state and fails it on a thrown error, a console
  error or a call no fixture answers. Avoid: screen run.
  screens plugin
- **changed run**: A test run narrowed to the screens a diff reaches.
  screens plugin
- **shoot**: `slotform screens shoot`, screenshots of chosen screens judged by the test run's own page
  checks. screens plugin
- **shared browser**: The one Chrome every screens command on the machine uses.
  screens plugin
