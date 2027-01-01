# Translations

Use canonical language tags in `i18n({ sourceLocale: "en", locales: ["en", "it"] })`. Include the source language. Use the same list for runtime selection. The language of the source messages need not be the default interface language.

## Edit and build

- Run `pnpm exec slotform i18n extract` after changing source messages or locales. Review the diff: extraction removes obsolete messages and refreshes the source language from code. Review translations when the wording of an explicit ID changes. Translate and commit the PO catalogs, not the generated files in `.slotform/`.
- Run `pnpm exec slotform i18n check` to find untranslated display text and missing or stale translations. A production build runs the same checks. Development can use source text while translations are incomplete.
- While an existing app is being marked, set `adopting: true`. A build then checks only that the catalogs match the code, and shows the source text where a translation is missing. `slotform i18n check` still reports everything. Remove the option when that check passes.
- Each project owns its catalogs. The browser reads `src/locales/{locale}/messages.po` from messages in `src/app/`, `src/shared/` and the source modules that `src/app/` loads. The server reads `src/server/locales/{locale}/messages.po` from everything else in `src/` and the source modules it loads. Modules of a workspace package count when the package runs from source. Name other folders whose messages belong to the server catalog in `sources`, such as those of a desktop program that is built on this project. Keep server-only messages out of modules that the browser loads. Never extract user data, instructions or secrets.
- In a project with a separate worker TypeScript project, include `.slotform/locales` in `tsconfig.worker.json` before importing server catalogs.

## Hardcoded text

The check reads JavaScript and TypeScript in the catalog source directories. It reports the file, line and column of literal text in JSX children, display props such as labels, placeholders, tooltips and accessible names, and common dialogs and notifications such as `alert`, `toast` and `notify`. It also checks label fields in app option objects. Mark the complete message at its source, including brand names that translators may leave unchanged.

The check follows inline alternatives, concatenation and template literals. It does not trace values through variables or arbitrary function calls. Keep display text separate from protocol values, logs and model instructions. Translate user-facing failures where they are displayed, not where an internal error is thrown.

## Render

- In a Vite client, import the named `messages` from each PO file. Create an instance with `setupI18n({ locale, messages: { en, it } })` from `@lingui/core`. In React, pass it to `I18nProvider` from `@lingui/react`. Use `useLingui` and `Trans` from `@lingui/react/macro` in components. For dynamic keys, define complete descriptors using `msg` from `@lingui/core/macro` and translate them when rendered.
- A page that `sealedDocument` of `@slotform/react-ui/node/document` bundles is not built by Vite. Pass `compile: compileMacros` from `@slotform/i18n/node/macros`. It shows the source messages.
- In Node, import the named `messages` from `.slotform/locales/{locale}/messages.ts` after generation. Use a request-local `setupI18n` instance named `i18n`. Call `i18n._({ id: "inbox.empty", message: "No mail" })` with literal descriptors for extraction. Node runs TypeScript directly: do not import macros or PO files. Run `pnpm exec slotform generate` after editing server translations.
- Translate whole sentences. Keep the currency with the amount and the time zone with the instant. Format with `Intl` using the requested regional locale, even if a more general catalog supplies the wording. On language changes, update the document language and direction without remounting forms.
