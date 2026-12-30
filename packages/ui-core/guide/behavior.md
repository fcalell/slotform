# Acts and reads

The traps that the types, the hover hints and the errors do not show.

- **Do not catch a rejection inside `onAct`.** A caught rejection resolves, so the act counts as done: its
  `done` is toasted and its `to` is followed. Let it reject, and the act's host shows the reason.
- **A repeated command checks a lost reply first.** While the same command stays mounted, dismissing the notice does not clear uncertainty. Repeating the command or choosing Check asks about the original submission. Without proof, neither sends again. After either shows a definite outcome, the next press is a new command. A `send` includes its input in this comparison. Give an `onAct` callback a non-secret `subject` that changes with its target or terms. Otherwise a press with changed inputs can still check the previous submission.
- **`or` hides a failure.** Use it for what only enriches (a name, a badge, an order). On the content
  itself, a failed read would look like an empty one.

## Editing a draft

Use `useForm` from `@slotform/ui-core/react/form` when fields depend on each other or a write can refuse individual fields. A single setting can keep its own change handler.

```tsx
const form = useForm({
  defaultValues: { name: "" },
  subject: id,
  validate: ({ name }) => name.trim() ? [] : [{ field: "name", message: "Write a name first." }],
});
const save = form.getSubmitProps({
  onSubmit: ({ send }) => send(rename.mutation(), { id, name: form.values.name.trim() }),
});

return (
  <>
    <TextSetting label="Name" {...form.getFieldProps("name")} />
    <Button label="Save" primary {...save} />
  </>
);
```

- **A refreshed read is not a new draft.** Key the editor by record. Supply every top-level field at mount. Put the destination and changing external terms in `subject`. A change withdraws a queued submission without discarding edits.
- **Validate ordinary fields together.** Return a blocking sentence or ordered field issues synchronously. An empty list or `undefined` means valid. The first issue blocks submission immediately. Each field shows its first message only after an edit, including a patch from `setValues`. A server refusal takes precedence until the field changes or you name it in `clearErrors`. Local checks never move focus.
- **Keep credentials out of ordinary fields.** The form library can expose them to development tools. Use `privateValues` instead. Check private or external requirements with `blocked` in `getSubmitProps`. Never serialize the whole draft. Project only the active fields into the mutation.
- **Keep the original `send` through confirmation.** Return the workflow's promise. A later confirming act supplies its own held-write listener. Do not retry a successful creation to repair a failed follow-up.
- **A lost reply is not a failed save.** Pressing Submit again on the unchanged draft checks the original `send` without repeating the workflow. It reports the outcome even if you already checked from a notice. Only after Submit reports that nothing applied can another press start a new submission. Without a status reader the outcome remains uncertain. Editing any field, including a private one, starts a new draft.
- **A refusal can arrive before a control mounts.** Use `mapIssue` for renamed or nested operation fields. Pass the first refused field's `focus` to an enclosing `EditRow` as well as the control. Keep the error visible in the closed row.
