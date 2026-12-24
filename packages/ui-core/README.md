# @slotform/ui-core

The part of the Slotform design system that depends on no platform: the tokens, the words, the component descriptors, the rules a component follows before it draws, and the React bindings that several platforms share.

It draws nothing itself. The web components are in `@slotform/react-ui`, which depends on this package, and there is no native renderer. To import its subpaths directly:

```bash
pnpm add @slotform/ui-core
```

The subpaths are the `exports` of `package.json`, each documented in its types.

## Guide

- [Accessibility](./guide/accessibility.md): what every component and screen must meet.
- [Acts, forms and reads](./guide/behavior.md): the traps the types do not show.

## License

MIT
