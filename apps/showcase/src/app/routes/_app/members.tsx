import { preload } from "@slotform/query/preload";
import { useMutation, useQuery } from "@slotform/query/tanstack-query";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { Section } from "@slotform/react-ui/components/old/section";
import { ActSheet, Sheet } from "@slotform/react-ui/components/old/sheet";
import {
	type RowRegions,
	Table,
} from "@slotform/react-ui/components/old/table";
import { toast } from "@slotform/react-ui/lib/toast";
import type { Option, TableColumn } from "@slotform/ui-core/descriptors";
import { confirm } from "@slotform/ui-core/react/confirm";
import type { Query } from "@slotform/ui-core/read";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import type { AppRouter } from "../../../../.slotform/worker";
import { api } from "../../lib/api.ts";

export const Route = createFileRoute("/_app/members")({
	loader: ({ context }) =>
		preload(context.queryClient, api.members.list.query()),
	component: Members,
});

type Member = AppRouter["members"]["list"]["__output"][number];

const ROLES = [
	{
		value: "admin",
		label: "Admin",
		line: "Manages members and settings",
	},
	{
		value: "member",
		label: "Member",
		line: "Creates and edits projects",
	},
	{ value: "viewer", label: "Viewer", line: "Reads and comments" },
] as const;

const ROLE_OPTIONS: Option<Member["role"]>[] = [
	{ value: "owner", label: "Owner", line: "Owns the workspace" },
	...ROLES,
];

const COLUMNS: TableColumn<Member>[] = [
	{
		key: "name",
		label: "Name",
		width: "1/4",
		sortable: true,
		cell: (member) => member.name,
	},
	{
		key: "email",
		label: "Email",
		kind: "source",
		sortable: true,
		cell: (member) => member.email,
	},
	{
		key: "role",
		label: "Role",
		kind: "chip",
		family: "violet",
		width: "measure-short",
		sortable: true,
		cell: (member) => member.role,
	},
	{
		key: "team",
		label: "Team",
		width: "measure-short",
		cell: (member) => member.team || null,
	},
	{
		key: "active",
		label: "Last active",
		kind: "age",
		width: "measure-short",
		sortable: true,
		cell: (member) => member.active,
	},
];

const ROW: RowRegions<Member> = {
	id: (member) => member.id,
	act: (member) => ({
		icon: "UsersRound",
		label: `Change the team of ${member.name}`,
		sheet: <TeamSheet id={member.id} />,
	}),
};

function TeamSheet(props: { id: string }) {
	const member = api.members.list
		.query()
		.select((list) => list.find((each) => each.id === props.id));
	const name = useQuery(member).data?.name;
	return (
		<ActSheet
			title="Change team"
			description={name}
			read={member}
			form={{
				act: api.members.update.mutation(),
				given: { id: props.id },
				values: member.select((each) => ({ team: each?.team })),
				fields: { team: { label: "Team" } },
				submit: { label: "Save", done: "Team saved" },
			}}
		/>
	);
}

const PERMISSIONS = [
	{
		value: "deploy",
		label: "Deploy to production",
		line: "Promote a preview and roll back",
	},
	{ value: "domains", label: "Manage domains" },
	{ value: "billing", label: "See billing" },
	{
		value: "logs",
		label: "Read logs",
		line: "Request and build logs of every project",
		recommended: true,
	},
] as const;

function InviteSheet() {
	return (
		<ActSheet
			title="Invite members"
			description="They join Acme once they accept the email."
			form={{
				act: api.members.invite.mutation(),
				values: { role: "member", permissions: ["logs"] },
				fields: {
					email: { label: "Email" },
					role: {
						label: "Role",
						description: "What they can change.",
						options: ROLES,
					},
					permissions: { label: "Permissions", options: PERMISSIONS },
				},
				submit: { label: "Send invite", done: "Invitation sent" },
			}}
		/>
	);
}

function Record(props: { member?: Member; onClose: () => void }) {
	const [shown, setShown] = useState(props.member);
	if (props.member && props.member !== shown) setShown(props.member);
	return (
		<Sheet
			open={props.member !== undefined}
			onClose={props.onClose}
			title={shown?.name ?? ""}
			description={shown?.email}
			form={
				shown && {
					act: api.members.update.mutation(),
					given: { id: shown.id },
					values: {
						role: shown.role,
						team: shown.team,
						deploys: shown.deploys,
					},
					fields: {
						role: {
							label: "Role",
							description: "What they can change.",
							locked:
								shown.role === "owner"
									? "The owner's role moves only when another member is made owner."
									: undefined,
							options:
								shown.role === "owner" ? ROLE_OPTIONS : ROLE_OPTIONS.slice(1),
						},
						team: { label: "Team" },
						deploys: {
							label: "Deploys",
							description: "Promotes previews and deploys to production.",
						},
					},
					submit: { label: "Save", done: `${shown.name} saved` },
					onDone: props.onClose,
				}
			}
		/>
	);
}

function MemberTable(props: { members: Query<readonly Member[]> }) {
	const members = useQuery(props.members).data ?? [];
	const [open, setOpen] = useState<string>();
	return (
		<>
			<Table
				columns={COLUMNS}
				items={props.members}
				row={ROW}
				selected={open}
				onOpen={setOpen}
			/>
			<Record
				member={members.find((each) => each.id === open)}
				onClose={() => setOpen(undefined)}
			/>
		</>
	);
}

function Members() {
	const members = api.members.list.query();
	const [invited, setInvited] = useState(true);
	const revokeInvitation = useMutation(api.members.revokeInvitation.mutation());
	const revoke = () =>
		confirm({
			title: "Revoke the invitation?",
			sentence: "The link in the email stops working. You can invite again.",
			act: {
				label: "Revoke",
				destructive: true,
				onAct: async () => {
					await revokeInvitation();
					setInvited(false);
					toast("Invitation revoked");
				},
			},
		});
	return (
		<Pane
			acts={[
				{
					key: "invite",
					primary: true,
					icon: "Plus",
					label: "Invite",
					sheet: <InviteSheet />,
				},
			]}
		>
			<Section
				title="People"
				description="Who works in Acme, and what each can change."
				read={members}
			>
				<MemberTable members={members} />
			</Section>
			{invited ? (
				<Section
					title="Invitations"
					items={[
						{
							key: "lea-northwind-io",
							title: "lea@northwind.io",
							facts: [
								{ tone: "waiting", label: "Pending" },
								"Invited 2 d ago by Ana Ruiz",
							],
							trailing: { value: "Member" },
							more: [
								{
									key: "resend",
									label: "Resend",
									icon: "Send",
									onAct: () => toast("Invitation sent again"),
								},
								{
									key: "revoke",
									label: "Revoke",
									icon: "UserMinus",
									destructive: true,
									onAct: revoke,
								},
							],
						},
					]}
				/>
			) : null}
		</Pane>
	);
}
