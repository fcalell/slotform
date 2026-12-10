# @slotform/node

## 0.3.0

### Patch Changes

- Updated dependencies [8d60035]
  - @slotform/ui-core@0.3.0
  - @slotform/query@0.3.0
  - @slotform/screens@0.3.0
  - @slotform/cli@0.3.0
  - @slotform/api@0.3.0
  - @slotform/vite@0.3.0

## 0.2.0

### Minor Changes

- e0e62c3: The source entry (`node .slotform/server.ts`) runs the same boot tasks as the bundle before services start, outside dev, so a source-run server applies its committed migrations at start. The slot `node.slots.bundleEntries` is `node.slots.bootEntries` (type `BootEntry`); a boot task names a file it reads by its copy's `to` through `copied(to)`.

### Patch Changes

- Updated dependencies [e0e62c3]
- Updated dependencies [bfef2b8]
- Updated dependencies [e0e62c3]
- Updated dependencies [97df5ac]
- Updated dependencies [e0e62c3]
- Updated dependencies [c8e624f]
- Updated dependencies [cedbe2b]
  - @slotform/api@0.2.0
  - @slotform/vite@0.2.0
  - @slotform/screens@0.2.0
  - @slotform/cli@0.2.0
  - @slotform/ui-core@0.2.0
  - @slotform/query@0.2.0

## 0.1.1

### Patch Changes

- @slotform/cli@0.1.1
  - @slotform/ui-core@0.1.1
  - @slotform/api@0.1.1
  - @slotform/query@0.1.1
  - @slotform/screens@0.1.1
  - @slotform/vite@0.1.1
