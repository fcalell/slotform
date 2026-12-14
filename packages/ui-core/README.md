# @slotform/ui-core

The design system both Slotform UI plugins render from: one closed token contract, the approved
foundations sheet as data behind six knobs, the words the molecules speak, the platform-invariant
variant matrices, the roster every component and its props are pinned to, and the laws that say
which token to pick. The contract subpaths export build-time data only, so each plugin renders its
own CSS from the same records and ui-core stays framework-free outside `react/*`. One subpath is Node-only:
`./manifest`, the guide pages the UI plugins index.

## Install

```bash
slotform add react-ui   # or: slotform add native-ui
```

Either plugin depends on `@slotform/ui-core`; to import its subpaths directly, `pnpm add @slotform/ui-core`.

The subpaths:

- `@slotform/ui-core/tokens`: the contract as data, the sheet's every value, the knob defaults and
  the English `words`.
- `@slotform/ui-core/schema`: the zod `themeSchema` and `wordsSchema`, and the `Theme` input type.
- `@slotform/ui-core/derive`: `deriveTheme(theme)` resolves the knobs into final values, one string
  per token, plus the motion scale as numbers.
- `@slotform/ui-core/emit`: the token records a plugin renders, `themeTokens`, `rootTokens`,
  `modeTokens`, `densityTokens`,
  `nativeMeasureTokens`, `reducedMotionTokens`, `shadowUtilities`, `RAISED_GROUND_TOKENS` and
  `SOFT_GROUND_TOKENS`.
- `@slotform/ui-core/cn`: `cn()`, the class merger, taught the contract's scales.
- `@slotform/ui-core/roster/<part>`: one file per part a plugin draws, holding the part's
  platform-invariant variant matrices, each a table with the cva built from it right after, and its
  single-class-set constants; `roster/shared` holds the sets no one part owns. The prop types a
  component shares across plugins sit with them: `ContentTone` (`roster/shared`), a glyph's ink;
  `IconFit` (`roster/icon`), the `ICON` matrix's `meta`, `body` or `control`, what an icon sits
  beside, which picks `icon-meta`, `icon` or `icon-control`; `ButtonFit` and `IconButtonFit`
  (`roster/button`), what an act sits in, read off each matrix's `fit` axis; `TextRole`
  (`roster/text`), the `body` and `meta` roles `Text` draws.
- `@slotform/ui-core/descriptors`: `IconName`, `Act`, `LinkAct`, `IconAct`, `Run`, `Runs`, `StatusMark`, `ChipMark`, `RowMark`, `Fact`, `RecordFact`,
  `Option`, `OptionLeading`, `OptionGroup`, `OptionPick`, `MultiPick`, `Row` (`RowItem`, `FileItem`), `Band`, `PlaceSpec`, `Hunk`, `Confirmation`, `Decision`,
  `Lock`, `TableColumn`, `TableRowRegions`, `Stage`,
  `StageEnd` and the other framework-free types a prop carries.
- `@slotform/ui-core/rules`: what the Rules editor and the Picker decide before they draw, free of
  any framework: `pairSet`, `isTyped` and `marked`.
- `@slotform/ui-core/streaming`: `closeOpenRuns`, a still-arriving reply's Markdown with the runs open at its end closed, free of any framework.
- `@slotform/ui-core/read`: the read model, free of any framework and of TanStack: `readState`, a read's phase (idle, waiting, ready, failed, missing) and flags (busy, stale, more, streaming, paused) from the few fields of a query's result it names; `frameOf` and `turnOf`; `isEnded`, whether a frame's shape or a selection's phase says its read ended (failed or missing); the `Read` handle (`key`, `kind`, `missing`), `Selection`, `Datum`, `combine`, `lift`, `Drawn` and `paints`, the stand-in and the sample, `shownText` (what a text region given as a `Datum` draws), the frame's holds and flags, and `planSelections`/`planFrame`, the pure core of the hooks. The binding that runs the reads builds a `Read` with `readOf`. `endedSentence` is the sentence a failed or missing row says.
- `@slotform/ui-core/acts`: what an act is made of apart from what runs it: `isThenable`, `afterRun` (what follows a run once it ends, failed or not), `drew`/`wasDrawn`, `placed`/`isPlaced` (a rejection whose sentences its own host draws in place), `Offered` and `offered` (an act as a region takes it, and that made whole), `startAttempt`, `keepSave`, `Issue`, `Unreached`, a more menu's items (`moreMenu`), and an icon act given as its own datum as its host draws it (`offerOf`).
- `@slotform/ui-core/sheets`: the queue of sheets acts open: `openSheet`, `closeSheet`, `closeSheets` (the sheets opened up to a given one, as the location they opened over is left), `openSheets` (its read), `closeOnResolve` (a sheet closed once its run resolves) and `SheetEntry`.
- `@slotform/ui-core/scope`: the route's registered scope (`registerScope`, `releaseScope`, `registeredScope`, `ScopeIds`) and `mergeScope`.
- `@slotform/ui-core/listen`: `QueryListeners`, the shape of the query provider's `listen`.
- `@slotform/ui-core/react/port`, `/react/read`, `/react/acts`, `/react/form`, `/react/scope` (React and TanStack Query, optional peers): the read hooks (`useSelections`, `useFrameRead`, `useWindow`, `useNextPage`, `useDraft`, `useAttempt`, ...), which observe a read's query through TanStack Query (its options are `ReadOptions`, its answer `ReadAnswer`, both TanStack's types), `createActs` (a platform's `useAct` and `useHeldDraft` over its `ActPlatform`, with `Acting` and `Attemptable`), `useOffer`, `useOffers` and `useMoreMenu` (an act, a bar's acts or a more menu as a region takes them, each painting while its read waits and ending blocked once it ended), `useFormModel` (a form's model over its procedure, `FormModel` with each field's `FieldModel`, read from `FormModelProps`), `FrameHolds`, `ScopeBoundary`, and `ReadPort`, the plain functions a binding (`@slotform/query`) provides the components through. A component asks the port to say whether a fetch is the next page's, to retry a read, to load a window's pages or wait for fetches to settle, to run an act and carry the binding's context into a portal, to word a failed act (its refusal sentence, whether it retries, its schema issues), to give a procedure's schema, to answer whether the caller may do an action, and to warm a route's reads. With no `QueryProvider` above, the first read hook throws TanStack Query's missing-client error, an act runs as it is, and a port function that needs the client throws naming `QueryProvider`.
- `@slotform/ui-core/react/words`, `/react/clock`, `/react/arrive`, `/react/reason`, `/react/touched`, `/react/confirm`, `/react/sheets`, `/react/frame`, `/react/field` (React, an optional peer): what both UI plugins' components share over React alone: the words (`WordsProvider`, `useWords`), the one coarse clock (`useClock`, `usePending`), a list's arrivals (`useArrivals`, `useDrawn`), a blocked act's reason host and press (`ReasonHostContext`, `usePressed`, `useReasonShown`), a form's or sheet's touched state (`TouchedContext`, `useTouched`, `useTouchState`, `usePageTurn`), the decision queue (`confirm`, `ask`, `askDiscard`, `dismissConfirmation`, `useConfirmations`), what a sheet outlet draws (`useDrawnSheets`, and `OpenedSheet`, the sheet a subtree stands in, which an act's `close` closes), `ShellHome`, and the field contexts `FieldDisabled` and `FieldOwned`.
- `@slotform/ui-core/same-by`: `sameBy`, a collection row's `memo` comparison (its item by value, the other props by identity), free of any framework.
- `@slotform/ui-core/paint`: what a part draws while its data is not here, free of any framework:
  `paintText` (deterministic filler of a role's length), `painting` (a region over a painted item, a
  throw painting the region), `PAINT_ROWS` and `PAINT_TURNS`, and `tuned` (the live `waitDelay`,
  `actDelay` and `waitMin` a bench tunes, with `paintWait`, the minimum hold on a first load).
- `@slotform/ui-core/arrive`: `arrivals`, the keys a collection did not hold when it first drew,
  which fade in on their own.
- `@slotform/ui-core/list-state`: what a collection decides before it draws, free of any framework:
  a table's records,
  sort and tick logic (`tableRecords`, `sorted`, `tickable`), a tree's visible rows (`treeRows`),
  the states a meter, a step count and a rail draw (`levelOf`, `stepStateOf`, `stagesShown`) and
  the set a toggled value leaves (`toggled`), a title's cut (`valueCut`, its stem and
  the last four characters it keeps), and the one reading of a list of facts (`splitFacts` into `FactPart`s, with
  `isStatusFact`, `isWarningFact`, `isChipFact`, `isMarkFact`, `says` and `wordless`), of an option's
  leading (`optionLeading`) and of the line under its label (`optionMeta`), the reads a Section's pick rows draw their options from (`optionReads`), a row
  title's reading (`isAbsent`, `isCopy`, `titleWords`), a record fact's key (`factKey`) and a file
  row's glyph and path split (`glyph`, `split`).
- `@slotform/ui-core/file`: `accepts(file, accept)`, whether a picked file matches a control's
  `accept` list, `kindsOf(accept, words)`, the kinds that list names in the viewer's words,
  `pickerTypes(accept)`, the MIME types a platform's picker filters by, and `fileSize(bytes)`, a
  file's size in the viewer's language.
- `@slotform/ui-core/commit`: `commitMoment()`, when a typing control's value is final: on
  leaving the field or Enter, only when it changed since focus, Escape restoring the value at
  focus, and ending the edit. Both plugins' `Input` drive their `onCommit` with it.
- `@slotform/ui-core/reason`: `pressStands(blocked, pressedUnder)`, whether a blocked act's press
  still shows its reason: a press is kept as the reason it came under and stands while the act
  is blocked by that reason, so unblocking or a different reason forgets it in render.
- `@slotform/ui-core/leave`: `createLeave()`, whether leaving a form asks: the form's edit by value writes it (a
  value put back un-edits it), the filled act's press clears the edit while the act runs (`run`; a rejection puts it back), and a leave
  attempt asks once while the form stands edited. Both plugins' forms drive it.
- `@slotform/ui-core/form`: what a `Form` is made of on both platforms: the `FieldSpec`, `FormFields`,
  `MergedInput`, `FormGroupOf`, `Can` and `FormSubmit` types, `pathOf` (a procedure's dotted path, from its mutation key), `formInput` (a
  procedure's input as one object, a union of objects merged) with `standsUnder` (whether a key only some of the union's members have stands under
  the draft), and the derivation of a field from a procedure's input JSON Schema
  (`derive`: its control, whether it is required, its values; `toShown`, `isEmpty` and `toInput`:
  what the control shows, whether it is empty and the value the input takes; `readPicked`: a picked
  file as the text or base64 a `file` field sends). No React.
- `@slotform/ui-core/route`: where an address stands among a shell's places, by plain string
  parsing (React Native's `URL` is partial): `isCurrent(route, at)`, whether a row's route is
  current (a route is current below it, the root `/` only at itself, a query narrows it to the
  addresses carrying each parameter, a hash to the address carrying it), and `placeAt(places, at)`,
  the route of the place that owns the address: of the places that hold it, the longest pathname,
  then the most query parameters, the root `/` holding every address so it owns what no other
  place claims. Both Shells select by `placeAt`; the rows use `isCurrent`. Places nest
  (`PlaceSpec.children`): `flatPlaces(places)` lists a tree's places, each before its children, for
  `placeAt`; `placeTrail(places, at)` the routes from the top-level place down to the owner of the
  address; `placesFolded(places, chosen, trail)` the branches a sidebar draws folded (the viewer's
  choice by route, else open on the current path).
- `@slotform/ui-core/format`: `formatterFor(kind, lang, options)`, the platform's `Intl` number,
  date and relative-time formatters, built once per kind, language and options; every formatter
  both plugins use comes from it, and `initials(name)`, the letters an avatar draws without its
  image.
- `@slotform/ui-core/chart`: what a `BarChart` decides before it draws: `chartScale(peaks, figures)`,
  its axis step, band count and top over a floor of zero (four even bands, or a step of 1 over the
  peak rounded up for a small whole-number chart), `levelScale(figures)`, a level's axis around its
  readings (four bands, the floor a step under the lowest and the top over the highest), and
  `chartShare(value, scale)` where a value stands on it, `timeSpace(index, count)`, the space in regions
  a time between the ends stands in (it draws where that holds `TIME_SPACE` times the longest time),
  `chartHead(series, keys, level)`, the figures its head draws (the sum, or with `level` the bars'
  span, lowest to highest), `spanText` and `spanUnit`, a head figure's text and the unit's word
  after it, `levelUnit(unit)`, whether a unit never sums (`%`, `°C`) so its chart is a level, and
  `unitOf(unit, count)`, a unit's word at the figure it follows (a word, or `{ one, other }`).
- `@slotform/ui-core/clock`: what a clock-read part draws, as functions of its times and now:
  `timeLeft`, `trackTime` (a time as `3:07`), a `PendingAttempt` with `pendingAttempt` and `pendingShare` (a `Banner` with `until`'s clock
  and fill), and an ISO moment's age: `ageOf` (its value and unit), `ageWords` (long) and `ageShort`
  (a row's "2 min"). Both plugins tick `now` from one shared clock.
- `@slotform/ui-core/roster`: the component roster as data (`STATES`,
  `rosterEntries(platform?)`): the layer, prop names, drawn class sets, moves, states and
  platforms of every component the plugins ship.
- `@slotform/ui-core/canvas`: what a `Canvas` and its consumers decide from a graph, free of any
  framework: `pathOrder(nodes, edges)`, every node id once, depth first from the roots with a node
  of several predecessors placed after its last and a cycle cut at its back edge; `backEdges(order,
  edges)`, the ids of the edges whose target is at or before its source; and `HANDOFF_GLYPH`.
- `@slotform/ui-core/store`: `createStore`, a value held outside React that `useSyncExternalStore` reads through `subscribe` and `get`.
- `@slotform/ui-core/action-bar`: what an action bar derives from its acts: the failure line's held text (`NO_FAILURE`), `chosenAbsent` and `kindOf`.
- `@slotform/ui-core/banner`: `GLYPHS` and `TOAST_GLYPHS`, the glyph each banner and toast tone draws.
- `@slotform/ui-core/controls`: what a control derives from its value: `wordCount` for a text area and `STATES`, a checkbox's state names.
- `@slotform/ui-core/pick`: what a picker derives from its options and value: the search threshold (`SEARCH_PAST`), the one-or-several split (`Several`), the option groups (`groupsOf`, `isGrouped`), the rows a waiting list paints (`paintedOptions`), the current pick (`pickCurrent`) and the tab a location selects (`linkAt`).
- `@slotform/ui-core/prose`: the reading of a markdown text: `parts` and `Part`, `keyed` (each token keyed by its source), `safeHref` (a link's target unless its scheme runs script) and `decodeHTML` (a text token's character references decoded).
- `@slotform/ui-core/line-diff`: the line diff of two texts and the numbers a `Diff` draws: `lineHunks`, `held`, `indented`, `hunkKey`, `hunkContext`, `elidedBefore`, `tokenParts`, `lineKey`, `numbersAt` and `numbersOf`.
- `@slotform/ui-core/stages`: the rail below a stage (`railBelow`, `RailState`) and the painted rail's stages (`WAITING`).
- `@slotform/ui-core/runs`: the words of a part and a line of parts, free of any view: `runsOf`, `partRuns`, `partText`, `factParts`, `flowRuns`, `filled`, `isRun` and `isCode`.
- `@slotform/ui-core/overflow`: the one overflow rule for acts that stand side by side: `actsSplit`, `rowOneLine`, `rulesOneRow`, `definitionsOneRow`, `actsStackedMax` and `ROW_TITLE_LINES`.
- `@slotform/ui-core/follow`: the easing a scripted move takes frame by frame: `eased` (a named curve at a share of the move) and `mix`.
- `@slotform/ui-core/roll`: how a figure that changes while shown moves: `rollOf` and `rollShift`.
- `@slotform/ui-core/scramble`: the glyph region's scramble, pure over the tick it is given: `frame`, `decode`, `lockedAt`, `seedOf`, `busy` and `createTicker`, the one ticker every region of a page shares.
- `@slotform/ui-core/window`: how a long collection windows: `windowEntries`, `ranged`, `pagesCovering`, `VIRTUAL_FROM` and `OVERSCAN`.
- `@slotform/ui-core/drag`: drag and drop, free of any framework: when a press becomes a drag (`pressed`), which side of a row a pointer is on (`sideOf`), where a move lands (`movedTo`, `moveOf`, `stepOf`, `moveEntry`), how deep a drag stands in a scroller's edge band and the distance a frame carries it there (`edgeDepth`, `edgeSpeed`), the band's entry and steps (`bandAt`) and the drop a drag is accepted by (`accepts`).
- `@slotform/ui-core/waveform`: a waveform's arithmetic: the peaks reduced to columns (`columnCount`, `columns`), each column's box and the playhead's place (`columnBoxes`, `headAt`, `COLUMN`), the moment a pointer or key names (`momentAt`, `seekKey`, `shareOf`) and the keyboard's steps (`SEEK`).
- `@slotform/ui-core/player`: the audio player's rules, free of the sound: `createPlayer` over a `PlayerHost`, the store an app connects its `Engine` to (the `Engine` makes the `Output`), `windowQueue`, `keyOf`, `neighbour` and `shortcut`, with `QueueProvider` and the player's types.
- `@slotform/ui-core/qr`: `qrModules`, a QR code's modules as one SVG path, so both platforms draw the same code, or none for a text no version holds.
- `@slotform/ui-core/manifest`: `uiCoreGuide`, the package's `guide/` pages with their load
  triggers, which react-ui and native-ui contribute to `cliSlots.guide`.

The package's `guide/` is how to design on it: the screen recipe (`screen.md`), the voice (`voice.md`:
the anchor, its pinned screens and the floors, with the decisions on its `face-*.md` pages), and the rules and
shapes both platforms' screens follow, one page per topic: `places.md`, `controls.md`, `pictures.md`,
`tone.md`, `acts.md`, `sheets.md`, `links.md`, `forms.md`, `rows.md`, `facts.md`, `frames.md`,
`waiting.md` and `words.md`.

The contract has two modes, `light` and `dark`. `themeTokens` seeds the light colors and the touch
density set into the `@theme` block as well, because Tailwind v4 generates no utility from a
property declared only inside a variant block; which mode and density seed it never shows, since
every utility reads its variable and the active scope sets it.
