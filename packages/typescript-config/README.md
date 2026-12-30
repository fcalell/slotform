# @slotform/typescript-config

TypeScript presets for Slotform projects. The CLI selects the app presets for you.

For a separate Vite client, install `@slotform/typescript-config` as a development dependency and extend the web preset in `tsconfig.json`:

```json
{
  "extends": "@slotform/typescript-config/web-vite.json"
}
```

Compare the [base](base.json), [Node](node-tsx.json), [web](web-vite.json) and [build](build.json) presets.

[Slotform](https://github.com/fcalell/slotform#readme) · [MIT license](https://github.com/fcalell/slotform/blob/master/LICENSE)
