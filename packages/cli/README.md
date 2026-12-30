# @slotform/cli

Create a TypeScript app and connect Slotform plugins. Start with React and Vite on Node.js 24.14 or later:

```sh
pnpm dlx @slotform/cli init my-app --plugins vite,react,react-ui
cd my-app
pnpm dev
```

Edit `src/app/routes/index.tsx` to change the welcome page. In the project, `pnpm exec slotform --help` includes the commands your plugins provide.

[Working with an existing project](guide/project.md)

[Slotform](https://github.com/fcalell/slotform#readme) · [MIT license](https://github.com/fcalell/slotform/blob/master/LICENSE)
