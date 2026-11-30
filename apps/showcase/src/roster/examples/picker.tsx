import { Picker } from "@slotform/react-ui/components/picker";
import type { Option, OptionGroup } from "@slotform/ui-core/descriptors";
import { expect, screen, waitFor } from "storybook/test";
import type { Examples } from "../example.ts";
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
} satisfies Examples;
