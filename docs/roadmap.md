# Slotform roadmap

## Before release

- **Package verification.** Run the full release rehearsal on a clean revision. Verify a fresh Worker deployment and an upgrade with a remote D1 binding. Local and targeted checks cannot establish those paths.
- **Interaction under load.** Verify that a failed save cannot overwrite a newer choice, old search results stay out of a new search and repeated attachment requests do not duplicate work. Which failures appear only with a real service?
- **Device coverage.** Compare generated Expo clients, linked projects and packaged installs. Check touch targets, scrolling, pen input, autofill, keyboard undo, input methods and screen readers on real devices. Where does behavior differ?

## Open questions

- **Native interaction.** Which parts of the web interaction model transfer to a phone, and which belong to the native app?
- **Building with an agent.** Where do developers and coding agents still need prose to avoid a mistake? Can a default, type or diagnostic remove that need?
- **Visual review.** What evidence would make a repeatable comparison useful, and which judgments require the designer?
- **Documentation site.** Help a developer go from a first route to a deployed app. How should the site present the guides for each release alongside examples and reference drawn from code?
