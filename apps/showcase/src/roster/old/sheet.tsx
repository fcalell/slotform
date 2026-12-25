import { Button } from "@slotform/react-ui/components/old/button";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { type Row, Section } from "@slotform/react-ui/components/old/section";
import { ActSheet, Sheet } from "@slotform/react-ui/components/old/sheet";
import { Panes, Shell } from "@slotform/react-ui/components/old/shell";
import type { Option, PlaceSpec } from "@slotform/ui-core/descriptors";
import type { State } from "@slotform/ui-core/roster";
import { BREAKPOINT_PX } from "@slotform/ui-core/tokens";
import { expect, screen, waitFor, within } from "storybook/test";
import { api } from "../../app/lib/api.ts";
import type { Examples } from "../example.ts";
import { axNode, hostOf } from "../host.ts";
import { readIn } from "../reads.ts";

const PLACES: PlaceSpec[] = [
	{ label: "Projects", icon: "Folder", route: "/projects" },
	{ label: "Deploys", icon: "Rocket", route: "/deploys" },
	{ label: "Members", icon: "Users", route: "/members" },
	{ label: "Settings", icon: "Settings", route: "/settings" },
];

const ROLES: Option<"admin" | "member" | "viewer">[] = [
	{ value: "admin", label: "Admin", line: "Manages members and settings" },
	{ value: "member", label: "Member", line: "Creates and edits projects" },
	{ value: "viewer", label: "Viewer", line: "Reads and comments" },
];

const PERMISSIONS: Option<"deploy" | "domains" | "billing" | "logs">[] = [
	{
		value: "deploy",
		label: "Deploy to production",
		line: "Promote a preview and roll back",
	},
	{ value: "domains", label: "Manage domains" },
	{ value: "billing", label: "See billing" },
	{ value: "logs", label: "Read logs", recommended: true },
];

const MEMBERS: Row[] = [
	{
		key: "ana",
		leading: { avatar: { name: "Ana Ruiz" } },
		title: "Ana Ruiz",
		facts: ["Owner"],
	},
	{
		key: "jonas",
		leading: { avatar: { name: "Jonas Becker" } },
		title: "Jonas Becker",
		facts: ["Admin"],
	},
];

const PREVIEWS: Row[] = [
	{
		key: "pr-412",
		leading: { icon: "GitPullRequest" },
		title: "pr-412.acme.dev",
		facts: ["fix/cart-totals", "3 d old"],
	},
	{
		key: "pr-398",
		leading: { icon: "GitPullRequest" },
		title: "pr-398.acme.dev",
		facts: ["feat/rate-limits", "9 d old"],
	},
	{
		key: "pr-377",
		leading: { icon: "GitPullRequest" },
		title: "pr-377.acme.dev",
		facts: ["chore/node-24", "21 d old"],
	},
];

const invite = (email?: string) => (
	<Shell places={PLACES}>
		<Panes title="Members">
			<Pane>
				<Section title="Members" items={MEMBERS} />
				<Sheet
					open
					onClose={() => {}}
					title="Invite members"
					description="They join Acme once they accept the email."
					form={{
						act: api.members.invite.mutation(),
						values: { email, role: "member", permissions: ["logs"] },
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
			</Pane>
		</Panes>
	</Shell>
);

const removePreviews = (state: State, onAct: () => unknown = () => {}) => {
	const read = readIn("sheet/previews", state, PREVIEWS, []);
	return (
		<Shell places={PLACES}>
			<Panes title="Deploys">
				<Pane>
					<Section title="Previews" items={PREVIEWS} />
					<Sheet
						open
						onClose={() => {}}
						title="Remove old previews"
						description="Previews older than three days stop serving at once."
						read={read}
						empty={{ sentence: "No preview is older than three days." }}
						edited={false}
						submit={{
							label: "Remove 3 previews",
							destructive: true,
							blocked: state === "empty" ? "Nothing to remove." : undefined,
							onAct,
						}}
					>
						<Section items={read} />
					</Sheet>
				</Pane>
			</Panes>
		</Shell>
	);
};

function PruneSheet() {
	return (
		<ActSheet
			title="Remove old previews"
			description="Previews older than three days stop serving at once."
			edited={false}
			submit={{
				label: "Remove 3 previews",
				destructive: true,
				onAct: () => {},
			}}
		>
			<Section items={PREVIEWS} />
		</ActSheet>
	);
}

const raised = (popup: Element) => {
	const box = popup.getBoundingClientRect();
	return Math.round(box.bottom) === innerHeight && Math.round(box.left) === 0;
};

const INSPECTED = "Rename domain";

const inspector = () => (
	<Shell places={PLACES}>
		<Panes title="Domains">
			<Pane
				fill
				sheet={{
					open: true,
					onClose: () => {},
					title: INSPECTED,
					description: "Links to the old name redirect for 30 days.",
					form: {
						act: api.forms.rename.mutation(),
						given: { workspaceId: "acme" },
						values: { name: "shop.acme.dev" },
						fields: { name: { label: "Domain" } },
						submit: { label: "Rename", done: "Domain renamed" },
					},
				}}
			>
				<Section
					title="Domains"
					items={[
						{
							key: "shop",
							leading: { icon: "Globe" },
							title: "shop.acme.dev",
							facts: ["storefront", "Production"],
						},
					]}
				/>
			</Pane>
		</Panes>
	</Shell>
);

const inspectorOf = (width: number) =>
	width >= BREAKPOINT_PX.desktop
		? screen.getByRole("region", { name: INSPECTED })
		: screen.getByRole("dialog", { name: INSPECTED });

export const examples = {
	inspector: {
		rest: inspector,
		focus: {
			render: inspector,
			play: async ({ loaded, userEvent }) => {
				const host = hostOf(loaded);
				const start = innerWidth;
				const first = await waitFor(() => inspectorOf(start));
				const typed = within(first).getByRole("textbox", { name: "Domain" });
				await userEvent.clear(typed);
				await userEvent.type(typed, "store.acme.dev");
				(typed as HTMLInputElement).setSelectionRange(3, 3);
				const other =
					start < BREAKPOINT_PX.desktop ? 1920 : BREAKPOINT_PX.tablet;
				for (const width of [other, start, other, start]) {
					await host.width(width);
					const shown = await waitFor(() => inspectorOf(width));
					const docked = width >= BREAKPOINT_PX.desktop;
					expect(screen.queryAllByRole("dialog")).toHaveLength(docked ? 0 : 1);
					const field = within(shown).getByRole("textbox", {
						name: "Domain",
					}) as HTMLInputElement;
					expect(field).toHaveValue("store.acme.dev");
					await waitFor(() => expect(document.activeElement).toBe(field));
					expect(field.selectionStart).toBe(3);
					const workspace = screen.getByText("shop.acme.dev");
					expect(
						workspace.closest("[inert], [aria-hidden='true']") === null,
					).toBe(docked);
					expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
						innerWidth,
					);
				}
				await host.key("Escape");
				expect(await screen.findByText("Discard your edit?")).toBeVisible();
			},
		},
	},
	invite: {
		active: {
			render: () => invite("jonas.becker@acme.app"),
			play: async ({ loaded, userEvent }) => {
				const host = hostOf(loaded);
				const name = "Invite members";
				const dialog = await screen.findByRole("dialog", { name });
				const email = within(dialog).getByRole("textbox", { name: "Email" });
				await userEvent.clear(email);
				await userEvent.type(email, "mei.tanaka@acme.app");
				const role = within(dialog).getByRole("combobox", { name: /^Role/ });
				await userEvent.click(role);
				await screen.findByRole("option", { name: /^Viewer/ });
				const turns: [number, number, Parameters<typeof host.media>[0]][] = [
					[390, 844, {}],
					[844, 390, {}],
					[390, 844, { forcedColors: true }],
					[480, 270, {}],
					[1920, 1080, { fullMotion: true }],
				];
				for (const [width, height, media] of turns) {
					await host.size(width, height);
					await host.media(media);
					const option = await screen.findByRole("option", { name: /^Viewer/ });
					await waitFor(() =>
						expect(
							option
								.closest("[role=listbox], [role=dialog]")
								?.contains(document.activeElement),
						).toBe(true),
					);
					const layer = option.closest("[role=dialog]");
					const nested = layer !== null && layer !== dialog;
					await expect(
						screen
							.getByRole("dialog", { name, hidden: nested })
							.querySelector("input"),
					).toHaveValue("mei.tanaka@acme.app");
					await axNode(host, "dialog", nested ? "Role" : name);
					await expect(
						document.documentElement.scrollWidth,
					).toBeLessThanOrEqual(innerWidth);
				}
				await host.key("Escape");
				await waitFor(() =>
					expect(screen.queryByRole("option", { name: /^Viewer/ })).toBeNull(),
				);
				const kept = screen.getByRole("dialog", { name });
				await waitFor(() =>
					expect(
						within(kept).getByRole("combobox", { name: /^Role/ }),
					).toHaveFocus(),
				);
				const send = within(kept).getByRole("button", { name: "Send invite" });
				send.scrollIntoView({ block: "nearest" });
				await expect(send.getBoundingClientRect().bottom).toBeLessThanOrEqual(
					innerHeight,
				);
			},
		},
		rest: () => invite("jonas.becker@acme.app"),
		disabled: () => invite(),
		focus: {
			render: () => invite("jonas.becker@acme.app"),
			play: async ({ loaded, userEvent }) => {
				const host = hostOf(loaded);
				const start = innerWidth;
				const name = "Invite members";
				const dialog = await screen.findByRole("dialog", { name });
				const field = within(dialog).getByRole("textbox", {
					name: "Email",
				}) as HTMLInputElement;
				await userEvent.clear(field);
				await userEvent.type(field, "mei.tanaka@acme.app");
				field.setSelectionRange(3, 3);
				const other = start < BREAKPOINT_PX.tablet ? 1920 : 390;
				for (const width of [other, start, other, start]) {
					await host.width(width);
					await waitFor(() =>
						expect(raised(dialog)).toBe(width < BREAKPOINT_PX.tablet),
					);
					expect(screen.getByRole("dialog", { name })).toBe(dialog);
					expect(within(dialog).getByRole("textbox", { name: "Email" })).toBe(
						field,
					);
					expect(document.activeElement).toBe(field);
					expect(field).toHaveValue("mei.tanaka@acme.app");
					expect(field.selectionStart).toBe(3);
					expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
						innerWidth,
					);
				}
				await host.key("Escape");
				expect(await screen.findByText("Discard your edit?")).toBeVisible();
				expect(field).toHaveValue("mei.tanaka@acme.app");
			},
		},
	},
	removePreviews: {
		rest: () => removePreviews("rest"),
		loading: () => removePreviews("loading"),
		empty: () => removePreviews("empty"),
		error: () => removePreviews("error"),
		busy: () => removePreviews("busy"),
		stale: () => removePreviews("stale"),
		paused: () => removePreviews("paused"),
		pending: {
			render: () => removePreviews("rest", () => new Promise<never>(() => {})),
			play: async ({ userEvent }) => {
				await userEvent.click(
					await screen.findByRole("button", { name: "Remove 3 previews" }),
				);
			},
		},
	},
	pruneOpen: {
		rest: {
			render: () => (
				<Shell places={PLACES}>
					<Panes title="Deploys">
						<Pane>
							<Section title="Previews" items={PREVIEWS} />
							<Button
								act="secondary"
								label="Remove old previews"
								sheet={<PruneSheet />}
							/>
						</Pane>
					</Panes>
				</Shell>
			),
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(
					await canvas.findByRole("button", { name: "Remove old previews" }),
				);
				await screen.findByRole("dialog", { name: "Remove old previews" });
			},
		},
	},
	recoveryCodes: {
		rest: () => (
			<Shell places={PLACES}>
				<Panes title="Settings">
					<Pane>
						<Section
							title="Sign-in"
							items={[
								{
									key: "passkey",
									leading: { icon: "KeyRound" },
									title: "Passkey on this Mac",
									facts: ["Added today"],
								},
							]}
						/>
						<Sheet
							open
							onClose={() => {}}
							title="Save your recovery codes"
							description="Each code signs you in once if you lose your passkey."
							submit={{ label: "I saved them" }}
						>
							<Section
								items={[
									{ label: "1", title: { code: "7KQ2-M9XD" } },
									{ label: "2", title: { code: "P4WN-3HTA" } },
									{ label: "3", title: { code: "ZB8E-61RC" } },
								]}
							/>
						</Sheet>
					</Pane>
				</Panes>
			</Shell>
		),
	},
	docked: {
		rest: () => (
			<Panes title="Domains">
				<Pane
					sheet={{
						open: true,
						onClose: () => {},
						title: "Rename domain",
						description: "Links to the old name redirect for 30 days.",
						form: {
							act: api.forms.rename.mutation(),
							given: { workspaceId: "acme" },
							values: { name: "shop.acme.dev" },
							fields: { name: { label: "Domain" } },
							submit: { label: "Rename", done: "Domain renamed" },
						},
					}}
				>
					<Section
						title="Domains"
						items={[
							{
								key: "shop",
								leading: { icon: "Globe" },
								title: "shop.acme.dev",
								facts: ["storefront", "Production"],
							},
						]}
					/>
				</Pane>
			</Panes>
		),
	},
} satisfies Examples;
