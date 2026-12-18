# Slotform

Slotform is a TypeScript framework for building applications on Workers or Node, the web and React Native. A project can use a single part or compose the stack. The product is the experience of building and maintaining an application, not just the components on its screens.

## Who builds with it

Design Slotform first for AI agents building and maintaining applications. A human owner must still be able to understand and review the result. This concerns the development experience, independently of whether the resulting application uses AI at runtime.

An agent adding a screen should be able to find the supported path locally, express the business decision once, get a useful error when it is wrong and show a human the result. If many agents need the same prose reminder, look for a missing default, type or diagnostic. An application does not need a model or an agent runtime to benefit.

## How to judge a change

- **The consumer supplies intent.** Infer everything the framework can know. A new option earns its place only when it represents a real product choice that cannot be derived.
- **The CLI coordinates.** Adding a feature in a plugin should not require teaching the CLI what that feature means.
- **Parts compose by need.** Adding a provider or a platform should not make behavior depend on plugin order or force unrelated plugins into the app.
- **The domain owns its facts.** Keep app identity shared, plugin concerns local and application policy in the application. Stead is a demanding consumer, not the definition of the framework.
- **One extension contract.** An independent plugin author should be able to use the same mechanisms as a bundled plugin.

## What people using the app should notice

A working keyboard path, legible states, meaningful control names, predictable recovery and a layout that fits are part of the component. Each consumer should not have to rebuild them. The current [visual floors](../packages/ui-core/guide/voice.md#floors) and package guides describe the available system. Current text layout is left to right. Dedicated screen-reader verification is not established by those floors.

The [framework review](roadmaps/redesign.md) covers the intended authoring and interaction changes. It is not a usage guide for the installed release.
