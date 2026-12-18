# Organizations and roles

`auth({ organization: true })` gives the app organizations, members with a role each, and
invitations. Re-export the organization tables (see [config](./config.md)). A procedure acts in
one organization by taking its `scope` (see [scopes](./scopes.md)), and checks the caller's role
with `can`.

## Roles

With `organization: true` the roles are Better Auth's `owner`, `admin` and `member`, over the
statements `organization: [update, delete]`, `member: [create, update, delete]`,
`invitation: [create, cancel]` and `team: [create, update, delete]`. An `owner` holds them all, an
`admin` all but deleting the organization, a `member` none.

Your own permissions take an access control and its roles, declared once in a module the config
and the web client both import:

```ts
// src/shared/access.ts
import { createAccessControl } from "@slotform/auth/access";

export const ac = createAccessControl({
  organization: ["update", "delete"],
  member: ["create", "update", "delete"],
  invitation: ["create", "cancel"],
  project: ["create", "update", "delete"],
});

export const roles = {
  owner: ac.newRole({
    organization: ["update", "delete"],
    member: ["create", "update", "delete"],
    invitation: ["create", "cancel"],
    project: ["create", "update", "delete"],
  }),
  editor: ac.newRole({ project: ["create", "update"] }),
};
```

```ts
// slotform.config.ts
import { ac, roles } from "./src/shared/access.ts";
auth({ organization: { ac, roles } }),

// src/app/lib/auth.ts
import { createAuthClient } from "@slotform/auth/client";
import { ac, roles } from "#/shared/access.ts";
export const authClient = createAuthClient({
  organization: { statements: ac.statements, roles },
});
```

`roles` replaces the default roles. Its statements name what `procedure({ can })` autocompletes.
A role is a `string` in the calls below: the roles are yours, so a name Better Auth does not know
is refused by the server, not the type.

## Rules

- Keep an `owner` role: Better Auth makes an organization's creator its owner.
- Keep the `organization`, `member` and `invitation` statements, granted to whoever manages them:
  Better Auth's own endpoints check them.
- Gate a procedure with `can: [action, resource]`, never by reading `member.role` in the handler.
- Never read the session's active organization: the organization comes from the scope's input.
- Delete an organization through `api.auth.organization.delete`, which removes its members
  and invitations first; your tables that reference `organization.id` with
  `onDelete: "cascade"` go with it. A raw `DELETE` fails on the foreign keys.
- Never call `"all"` a resource or `"manage"` an action: both are wildcards to the ability layer
  and throw.

## Slugs

An organization is served at `/<slug>`, so the server refuses a slug the app holds: the reserved
words (`admin`, `api`, `system`, `auth`, `new`, `settings`) and every top-level route of the app.
`auth.organization.create` and an `auth.organization.update` that sets a slug
answer it with `BAD_REQUEST` whose `data` holds the code `ORGANIZATION_SLUG_RESERVED` and
`fieldErrors: { slug }`. A form with a
`slug` field shows it there; a form that derives the slug from a name maps it onto the name.

## The web app's calls

`api.auth.organization.*` is the web app's way to manage organizations, members and invitations; each
needs a session, and a mutation invalidates the queries that read what it writes.

| Procedure | Input | Answers |
| --- | --- | --- |
| `list` (query) | none | the caller's organizations under the membership condition, each `{ id, name, slug, logo, role }`; reads `organization`, `member` |
| `create` | `{ name, slug?, logo?, metadata?, keepCurrentActiveOrganization? }`; a missing `slug` is the name's lowercase words joined by hyphens, and a name with no letter or digit needs one (`BAD_REQUEST` `ORGANIZATION_SLUG_REQUIRED`, `fieldErrors: { slug }`) | the organization's `{ id, name, slug, logo, createdAt }`; writes `organization`, `member`, `session` |
| `update` | `{ name?, slug?, logo?, metadata?, organizationId? }` | nothing; writes `organization` |
| `delete` | `{ organizationId }` | writes `organization`, `member`, `session` |
| `setActive` | `{ organizationId?, organizationSlug? }` | nothing, or with `mcp` `{ redirect, url }` (else `null`); writes `session` |
| `activeMember` (query) | none | the caller's member in the active organization: `{ id, organizationId, userId, role, createdAt, user: { id, email, name, image } }`; reads `member`, `session` |
| `members.updateRole` | `{ memberId, role, organizationId? }` | nothing; writes `member` |
| `members.remove` | `{ memberIdOrEmail, organizationId? }` | nothing; writes `member` |
| `invitations.create` | `{ email, role, organizationId?, resend? }` | nothing; writes `invitation` |
| `invitations.cancel` | `{ invitationId }` | nothing; writes `invitation` |
| `invitations.accept` | `{ invitationId }` | `{ invitation, member }`; writes `invitation`, `member`, `organization`, `session` |
| `invitations.reject` | `{ invitationId }` | nothing; writes `invitation` |

```ts
const organizations = useQuery(api.auth.organization.list.query()).data;
const create = useMutation(api.auth.organization.create.mutation());
const invite = useMutation(api.auth.organization.invitations.create.mutation());
await create({ name });
await invite({ email, role: "editor", organizationId });
```

Better Auth checks the caller's role against the statements on each call, and a refusal reaches the
app as an `ORPCError` (`FORBIDDEN`, with Better Auth's `data.code`).

## Inviting from your own procedure

An invitation that writes rows of your own beside it (the access it grants, the projects it opens)
is one procedure of yours that calls `inviteMember` from `@slotform/auth/runtime`. It invites as the
procedure's caller, a member's session or an MCP agent's grant alike, so an agent invites through
the same tool. Better Auth's checks apply as on `invitations.create`: the caller holds
`invitation: ["create"]`, only an `owner` invites an `owner`, and the email is no member and holds
no pending invitation. A refusal is the `ORPCError` that `invitations.create` answers.

```ts
import { inviteMember } from "@slotform/auth/runtime";

invite: procedure({ auth: true, scope: organization, can: ["create", "invitation"], writes: ["invitation", "invitationAccess"] })
  .input(z.object({ email: z.email(), role: z.string() }))
  .mutation(({ input, context }) =>
    inviteMember(context, { ...input, organizationId: context.organization.id }, (sent) =>
      context.db.insert(invitationAccess).values({ invitationId: sent.id }),
    ),
  ),
```

The invitation is written first and its email sent, then `write` runs with it. Your rows share no
batch with Better Auth's: when `write` throws, the invitation is cancelled as the caller (who needs
`invitation: ["cancel"]`) and the error is the call's. Check what your rows need before the call, so
`write` fails only when the database does.

## Abilities

`auth({ organization })` serves the caller's compiled rules per organization, and the client's
`useAbility(organizationId)` reads them (the query plugin's abilities page, `node_modules/@slotform/query/guide/abilities.md`).
Rules from a record's own data are in [abilities](./abilities.md).

**Check:** `slotform generate`, then `pnpm check` passes.
