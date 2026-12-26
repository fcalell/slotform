# Glossary

One meaning per word that Slotform uses in its own way.

## Framework

- **Slotform**: this framework: the plugins, the CLI and the design system. Avoid: stack.
- **consumer**: an application built on Slotform. Avoid: Slotform app.
- **plugin**: a self-contained contribution to an application, with its own configuration and behavior.
- **slot**: a typed, named value a plugin owns, and the only way a value crosses between plugins.
- **contribution**: a value one plugin gives to another plugin's slot.
- **slot graph**: the dependencies between slots, which decide the order they resolve in. Avoid: event lifecycle, hooks.
- **deploy target**: the plugin that runs the worker in development and deploys it. Avoid: server target.
- **worker**: the server program Slotform generates, on any deploy target.
- **scaffold**: a file Slotform creates once and the consumer then owns.
- **guide page**: a page a package ships for the agents and people who build on it, read at the installed version.
- **guide index**: the generated list of a consumer's guide pages and when to open each.
- **shortfall**: a framework bug or missing capability that blocks a consumer.
- **linked app**: a consumer using packages from a local Slotform checkout. Avoid: linked consumer, link mode.
- **version rule**: all public packages share one release version.

## Data and server

- **operation**: one business result, defined once and called the same way from everywhere. Avoid: procedure, endpoint.
- **query**: an operation that only reads. Avoid: read, for the operation.
- **mutation**: an operation that changes state, starts work, issues a credential or records evidence.
- **adapter**: a way operations are reached from outside, such as the client or MCP. An operation is exposed to each one by name, and a plugin can add its own.
- **outcome**: what an operation answers: done, decision, refused, failed, applied or unknown.
- **refusal**: a rejection the server worded for the viewer.
- **entity**: a named piece of state that operations declare they read or write.
- **scope**: a level of tenancy an operation runs inside, such as an organization or a project.
- **ability**: what the caller may do in a scope.
- **device key**: a key that lets a headless machine act as a user with no browser sign-in.
- **push**: applying the schema straight to the local database, with no migration.
- **further listener**: a named Node listener beside the main one, with an origin of its own.
- **update wall**: the app's screen that asks for an update of an outdated phone build. Avoid: upgrade screen.

## Interface

- **descriptor**: a part of a screen given as data, which the component that owns it draws.
- **look**: the colors, type and motion that every component is drawn with. An app chooses its accent and its mode.
- **accent**: the hue of what waits for the person. The greys lean away from it.
- **mode**: light or dark.
- **tone**: the shared vocabulary for the state a status, a banner or a toast reports.
- **words**: the text components draw on their own, which a consumer can translate whole.
- **selection**: a value derived from one or more queries. Avoid: chosen rows.
- **chosen**: the rows a person has ticked. Avoid: selection.
- **frame**: a region that holds one query and draws its waiting, failed, missing and empty states.
- **paint**: to draw a part's shape while its data is not here.

## Actions

- **act**: an action given as data, which its host draws and runs. Avoid: button.
- **attempt**: one run of an act, until its outcome is known.
- **submission**: one deliberate send of a mutation. Pressing again is another.
- **task**: what a person's unfinished edits are about: its caller, scope, operation, subject and purpose.
- **generation**: one uninterrupted hold of authority by a caller. Losing it, or signing in again, starts another.

## Checks

- **showcase**: the consumer in this repository: a page for each web component and one small app.
- **screens workbench**: the host that draws every route of an app in each state its queries can take, from fixtures, with no backend.
- **fixture**: a typed answer the workbench gives in place of the server.
- **release check**: the proof of the packed packages in real consumers, without publishing.
