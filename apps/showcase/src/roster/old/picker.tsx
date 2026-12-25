import { Picker } from "@slotform/react-ui/components/old/picker";
import type { Option, OptionGroup } from "@slotform/ui-core/descriptors";
import { useState } from "react";
import { expect, screen, waitFor } from "storybook/test";
import type { Examples } from "../example.ts";
import { hostOf } from "../host.ts";
import { readIn } from "../reads.ts";

const OWNERS: Option[] = [
	{
		value: "ada",
		label: "Ada Okafor",
		line: "Platform",
		leading: { avatar: { name: "Ada Okafor" } },
	},
	{
		value: "lucas",
		label: "Lucas Moreau",
		line: "Billing",
		leading: { avatar: { name: "Lucas Moreau" } },
	},
	{
		value: "mei",
		label: "Mei Tanaka",
		line: "Web",
		leading: { avatar: { name: "Mei Tanaka" } },
	},
];

const TAGS: Option[] = [
	{ value: "billing", label: "billing" },
	{ value: "infra", label: "infra" },
	{ value: "security", label: "security" },
	{ value: "docs", label: "docs" },
];

const PLANS_WITHOUT_INVOICE: Option[] = [
	{ value: "hobby", label: "Hobby", line: "One project, 100 build minutes." },
	{
		value: "team",
		label: "Team",
		line: "25 seats, 3,000 build minutes.",
		recommended: true,
	},
	{
		value: "business",
		label: "Business",
		line: "Unlimited seats, audit log export.",
		blocked: "Business needs an invoice address on file.",
	},
];

const REGIONS: Option[] = [
	"Amsterdam",
	"Frankfurt",
	"London",
	"Montreal",
	"Mumbai",
	"Oregon",
	"Paris",
	"Singapore",
	"Sydney",
	"Tokyo",
].map((label) => ({ value: label.toLowerCase(), label }));

function Regions() {
	const [region, setRegion] = useState<string | null>("paris");
	const [changes, setChanges] = useState(0);
	return (
		<div>
			<output aria-label="Changes">{changes}</output>
			<Picker<string | null>
				label="Region"
				options={REGIONS}
				value={region}
				onChange={(next) => {
					setChanges((was) => was + 1);
					setRegion(next);
				}}
			/>
		</div>
	);
}

const lit = () =>
	document.querySelector<HTMLElement>("[role=option][data-highlighted]")
		?.textContent;

const GROUPED: OptionGroup[] = [
	{
		label: "Production",
		options: [
			{ value: "web", label: "web" },
			{ value: "api", label: "api" },
		],
	},
	{
		label: "Staging",
		options: [
			{ value: "web-staging", label: "web-staging" },
			{ value: "api-staging", label: "api-staging" },
		],
	},
];

export const examples = {
	owner: {
		rest: () => (
			<Picker
				label="Owner"
				placeholder="Choose an owner"
				options={OWNERS}
				onChange={() => {}}
			/>
		),
		selected: () => (
			<Picker
				label="Owner"
				placeholder="Choose an owner"
				options={OWNERS}
				value="lucas"
				onChange={() => {}}
			/>
		),
		loading: () => (
			<Picker
				label="Owner"
				placeholder="Choose an owner"
				options={OWNERS}
				value={readIn("picker/owner", "loading", "lucas", "")}
				onChange={() => {}}
			/>
		),
	},
	ownerOpen: {
		rest: {
			render: () => (
				<Picker
					label="Owner"
					placeholder="Choose an owner"
					options={OWNERS}
					value="lucas"
					onChange={() => {}}
				/>
			),
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(canvas.getByLabelText(/^Owner/));
			},
		},
	},
	ownerArrow: {
		rest: {
			render: () => (
				<Picker
					label="Owner"
					placeholder="Choose an owner"
					options={OWNERS}
					value="ada"
					onChange={() => {}}
				/>
			),
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(canvas.getByLabelText(/^Owner/));
				await screen.findByRole("listbox", { name: "Owner" });
				await userEvent.keyboard("{ArrowDown}");
				const second = screen.getByRole("option", { name: /Lucas Moreau/ });
				await waitFor(() => expect(second).toHaveAttribute("data-highlighted"));
			},
		},
	},
	tags: {
		rest: () => (
			<Picker
				label="Tags"
				placeholder="Add tags"
				options={TAGS}
				value={[]}
				onChange={() => {}}
			/>
		),
		selected: () => (
			<Picker
				label="Tags"
				placeholder="Add tags"
				options={TAGS}
				value={["billing", "security"]}
				onChange={() => {}}
			/>
		),
	},
	tagsOpen: {
		rest: {
			render: () => (
				<Picker
					label="Tags"
					placeholder="Add tags"
					options={TAGS}
					value={["billing", "security"]}
					onChange={() => {}}
				/>
			),
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(canvas.getByLabelText(/^Tags/));
			},
		},
	},
	ownerBar: {
		rest: () => (
			<Picker
				fit="bar"
				label="Owner"
				options={OWNERS}
				value="lucas"
				onChange={() => {}}
			/>
		),
	},
	ownerBarOpen: {
		rest: {
			render: () => (
				<Picker
					fit="bar"
					label="Owner"
					options={OWNERS}
					value="lucas"
					onChange={() => {}}
				/>
			),
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(canvas.getByLabelText(/^Owner/));
			},
		},
	},
	tagsBar: {
		rest: () => (
			<Picker
				fit="bar"
				label="Tags"
				options={TAGS}
				value={["billing", "security"]}
				onChange={() => {}}
			/>
		),
	},
	tagsBarOpen: {
		rest: {
			render: () => (
				<Picker
					fit="bar"
					label="Tags"
					options={TAGS}
					value={["billing", "security"]}
					onChange={() => {}}
				/>
			),
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(canvas.getByLabelText(/^Tags/));
			},
		},
	},
	regionOpen: {
		rest: {
			render: () => (
				<Picker
					label="Region"
					options={REGIONS}
					value="paris"
					onChange={() => {}}
				/>
			),
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(canvas.getByLabelText(/^Region/));
			},
		},
	},
	planMenuOpen: {
		rest: {
			render: () => (
				<Picker
					label="Plan"
					options={PLANS_WITHOUT_INVOICE}
					value="hobby"
					onChange={() => {}}
				/>
			),
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(canvas.getByLabelText(/^Plan/));
			},
		},
	},
	serviceOpen: {
		rest: {
			render: () => (
				<Picker
					label="Service"
					options={GROUPED}
					value="api"
					onChange={() => {}}
				/>
			),
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(canvas.getByLabelText(/^Service/));
			},
		},
	},
	regionCross: {
		focus: {
			render: () => <Regions />,
			play: async ({ canvas, loaded, userEvent }) => {
				const host = hostOf(loaded);
				const wide = innerWidth;
				const across = wide >= 768 ? 320 : 1920;
				await userEvent.click(canvas.getByLabelText(/^Region/));
				const search = await screen.findByRole("combobox", { name: "Search" });
				await userEvent.click(search);
				await userEvent.keyboard("o");
				await userEvent.keyboard("{ArrowDown}");
				const query = (search as HTMLInputElement).value;
				const chosen = lit();
				await expect(query).toBe("o");
				await expect(chosen).toBeTruthy();
				for (const width of [across, wide, across, wide]) {
					await host.width(width);
					await waitFor(() =>
						expect(
							screen.getByRole("combobox", { name: "Search" }),
						).toHaveFocus(),
					);
					const now = screen.getByRole("combobox", { name: "Search" });
					await expect(now).toHaveValue(query);
					await waitFor(() => expect(lit()).toBe(chosen));
				}
				const names = [
					...document.querySelectorAll<HTMLElement>("[role=option]"),
				].map((option) => option.textContent);
				await userEvent.keyboard("{ArrowDown}");
				await waitFor(() =>
					expect(names.indexOf(lit() ?? "")).toBe(
						names.indexOf(chosen ?? "") + 1,
					),
				);
				await expect(canvas.getByLabelText("Changes")).toHaveTextContent("0");
				const trigger = canvas.getByLabelText(/^Region/);
				await userEvent.keyboard("{Escape}");
				await waitFor(() => expect(trigger).toHaveFocus());
				await waitFor(() =>
					expect(screen.queryByRole("combobox", { name: "Search" })).toBeNull(),
				);
				await userEvent.keyboard("{Enter}");
				const list = await screen.findByRole("listbox");
				await waitFor(() =>
					expect(
						across === 1920
							? list
							: screen.getByRole("combobox", { name: "Search" }),
					).toHaveFocus(),
				);
				await userEvent.keyboard("{ArrowDown}");
				await userEvent.keyboard("{Enter}");
				await waitFor(() => expect(trigger).toHaveFocus());
				await expect(canvas.getByLabelText("Changes")).toHaveTextContent("1");
			},
		},
	},
} satisfies Examples;
