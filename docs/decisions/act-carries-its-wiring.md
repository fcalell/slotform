# An act carries its wiring

An `Act` says what happens around its `onAct` as data: `confirm` (`{ title, sentence }`, asked
before it runs), `done` (the sentence toasted once it resolves), `to` (the route gone to once it
resolves), `close` (the sheet it stands in closed once it resolves; every open sheet also closes as
the location changes) and `sheet` (the sheet it opens in the root container's sheet outlet: an element of a
component that renders `ActSheet`, its state its own and its reads its own, the act passing only
ids; an act that opens a sheet has no `onAct`, the two being exclusive in the type, and `ActSheet`
types the sheet's form by its procedure). A `LinkAct` takes `blocked` and draws inert with its reason. The platform
runs them in one order. A consumer writes none of that by hand, and a
sheet a row opens goes through the same outlet (`openSheet`), never a search param or an open
flag in a component's state.

**Why.** Measured on one consumer: every one of 28 confirms wrapped `onAct` in
`confirm({ title, sentence, act })`, 53 of 54 writes toasted the same `done` sentence shape after
`mutateAsync`, 22 navigated after, and 28 of 36 `useState(false)` flags existed only to hold a
sheet an act opens. Each is one shape repeated, so it is the act's data, not the screen's code.

**Why a sheet is a component.** The `sheet` was first the props a `Sheet` takes, stored at the
press and drawn as they were then. Every sheet that held state outside its form froze: a pick that
changed what the sheet showed, a second step, a value a read brought later. The consumer that met it
mixed three conventions (act sheets, sheets the screen drew with a flag, sheets a route param
opened). An element the outlet mounts is a component like any other: its state and its reads live
in it, and the act hands it the ids it needs.

**Trade-off.** The `Act` descriptor is the platform's one orchestration point, so an act that
needs an order the platform does not sequence (a toast before a confirm, two sheets) has no form
and is a shortfall to file, not a hand-wired exception. `sheet` is a platform widening of the ui-core
descriptor (ui-core imports no React), as `WithReads` widens a row.
