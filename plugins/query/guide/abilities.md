# Abilities on the client

`ability(organizationId, record?)` from `@slotform/query/ability-client` is what the caller may do in that organization as a selection
of a `MongoAbility`: the rules of its role there, fetched once and cached per organization, read
like any read ([reads](./reads.md)). `useAbility(organizationId, recordRules?)` from
`@slotform/query/tanstack-query` is the same as a hook.

```tsx
const ability = useAbility(organizationId);
return ability.can("delete", "organization") ? <DeleteOrganization /> : null;
```

Gate an act with its `blocked` as a selection of the rules. It paints its box while the rules load,
stands still with no sentence when they are not asked for, and is blocked with the failed sentence
once that read has failed or is missing, never a false yes:

```tsx
const rules = ability(organizationId);
const remove = {
  label: "Delete",
  icon: "Trash",
  onAct: drop,
  blocked: rules.select((a) => (a.can("delete", "organization") ? undefined : "Only an owner can delete this.")),
};
<Section title="Danger" act={remove} />
```

Every act takes that `blocked`, wherever it stands, and the whole act or a more menu as a selection
too: a bar's acts (an `ActionBar`'s, a `Gate`'s, a `Form`'s, a Pane's), a sheet's `submit`, a row's,
a band's or a Section's act, a `Banner`'s, a `Canvas`'s, an `Input`'s or a `Picker`'s `act`, `Rules`'
`add`, a toast's act, every `empty.act`, and a lone `Button`'s `blocked` prop; each act paints and
ends alone (`node_modules/@slotform/react-ui/guide/acts.md`). A row's act given this way never holds the list back:
`act: (row) => ({ ...edit(row), blocked: rules.select((a) => (a.can("update", subject("Expense", row)) ? undefined : "Not yours.")) })`.
The rules read is ambient: no frame holds it.

The ability denies everything while the id is `undefined` (no request is made), when the caller is
no member, and, in the hook, while the rules load, so it never answers a false yes.

## A record's own rules

To layer a record's own rules, return `packAbility(ability)` from the procedure
(`@slotform/auth/ability`) and pass the packed field through: `useAbility(organizationId,
expense?.rules)`, or `ability(organizationId, expense.select((e) => e.rules))`, then
`ability.can("update", subject("Expense", expense))`. The packed rules carry the actions and subjects
the server's `defineAbility` declared, so the ability rebuilt over them is typed by them: a misspelt
action or subject is a type error, and nothing is spelt again on the client. That ability checks only
those names; a role grant (`can("delete", "organization")`) is checked on `useAbility(organizationId)`
or `ability(organizationId)`, whose names are untyped strings. A mutation that declares `writes` on an
organization subject (`writes: ["member"]` on a role change) invalidates every organization's
rules. Never read the ability instance out of the query cache: it is composed (memoized) outside
it, and a copy from the cache is a new instance every render.

**Check:** `pnpm check` passes, and under `pnpm dev` a member without the grant sees the act blocked with your reason.
