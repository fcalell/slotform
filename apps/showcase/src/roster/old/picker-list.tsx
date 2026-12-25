import { PickerList } from "@slotform/react-ui/components/old/picker-list";
import type { Option } from "@slotform/ui-core/descriptors";
import type { Examples } from "../example.ts";

const TAGS: Option[] = [
	{ value: "billing", label: "billing" },
	{ value: "infra", label: "infra" },
	{ value: "security", label: "security" },
	{ value: "docs", label: "docs" },
];

const PLANS: Option[] = [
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
	},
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

export const examples = {
	plan: {
		rest: () => (
			<PickerList
				label="Plan"
				options={PLANS}
				value={null}
				onChange={() => {}}
			/>
		),
		selected: () => (
			<PickerList
				label="Plan"
				options={PLANS}
				value="team"
				onChange={() => {}}
			/>
		),
		disabled: () => (
			<PickerList
				label="Plan"
				options={PLANS_WITHOUT_INVOICE}
				value="hobby"
				onChange={() => {}}
			/>
		),
	},
	tagsList: {
		selected: () => (
			<PickerList
				label="Tags"
				options={TAGS}
				value={["billing", "docs"]}
				onChange={() => {}}
			/>
		),
	},
} satisfies Examples;
