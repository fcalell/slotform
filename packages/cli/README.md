# @slotform/cli

The `slotform` command and the plugin system under it. It creates an app, adds and removes plugins, generates the files in `.slotform/`, and runs dev, build and deploy.

## Install

```bash
pnpm add -D @slotform/cli
pnpm exec slotform init my-app
```

`slotform --help` lists the commands, those of the app's plugins included. The subpaths are the `exports` of `package.json`, each documented in its types.

## Guide

[The project](./guide/project.md): the config, a fresh clone, updates, and what to do when something in Slotform is missing or broken.

## License

MIT
