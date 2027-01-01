# @slotform/i18n

Use Lingui to extract messages and compile catalogs for the browser and server.

```sh
pnpm exec slotform add i18n
```

Set the source language and supported locales in `slotform.config.ts`:

```ts
import { i18n } from "@slotform/i18n";

i18n({ sourceLocale: "en", locales: ["en", "it"] })
```

The source locale defaults to English. Omit `locales` for the source language alone. Your app chooses the active language, formatting preferences and time zone. See [translations](guide/translations.md) for extraction, translation and rendering.

[Slotform](https://github.com/fcalell/slotform#readme) · [MIT license](https://github.com/fcalell/slotform/blob/master/LICENSE)
