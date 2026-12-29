import { Actions, Button } from "@slotform/react-ui/components/button";
import {
	ChosenLine,
	Grid,
	type GridColumn,
	GridColumnPicker,
	useGrid,
} from "@slotform/react-ui/components/grid";
import { Pane } from "@slotform/react-ui/components/pane";
import { Search } from "@slotform/react-ui/components/search";
import { useState } from "react";

export default {
	title: "Components/Grid",
	parameters: { layout: "fullscreen" },
};

interface Bill {
	id: string;
	customer: string;
	status: string;
	due: number;
	amount: number;
	country: string;
}

const CUSTOMERS = [
	["Nordlys Café", "Norway"],
	["Bramble & Co", "United Kingdom"],
	["Atelier Fournier", "France"],
	["Hafen Studio", "Germany"],
	["Mercado Sol", "Spain"],
	["Lindgren Interiors", "Sweden"],
	["Tidewater Books", "Ireland"],
] as const;

const STATES = ["Paid", "Sent", "Overdue", "Paid", "Draft", "Paid"];

const BILLS: Bill[] = Array.from({ length: 64 }, (_, index) => {
	const [customer, country] = CUSTOMERS[index % CUSTOMERS.length] ?? ["", ""];
	return {
		id: `2027-${String(164 - index).padStart(4, "0")}`,
		customer,
		country,
		status: STATES[(index * 5) % STATES.length] ?? "Paid",
		due: 30 - (index % 29),
		amount: 120 + ((index * 367) % 2900),
	};
});

const money = new Intl.NumberFormat("en-GB", {
	style: "currency",
	currency: "EUR",
});

const COLUMNS: GridColumn<Bill>[] = [
	{ key: "id", name: "Number", value: ({ id }) => id, order: ({ id }) => id },
	{
		key: "customer",
		name: "Customer",
		value: ({ customer }) => customer,
		order: ({ customer }) => customer,
	},
	{
		key: "status",
		name: "Status",
		value: ({ status }) => status,
		tell: ({ status }) =>
			status === "Overdue" ? "bad" : status === "Paid" ? "good" : undefined,
	},
	{
		key: "country",
		name: "Country",
		extra: true,
		value: ({ country }) => country,
	},
	{
		key: "due",
		name: "Due",
		value: ({ due }) => `${due} May`,
		order: ({ due }) => due,
	},
	{
		key: "amount",
		name: "Amount",
		end: true,
		value: ({ amount }) => money.format(amount),
		order: ({ amount }) => amount,
	},
];

function Bills({
	first = [],
	waiting,
}: {
	first?: string[];
	waiting?: boolean;
}) {
	const grid = useGrid("Invoices", COLUMNS);
	const [chosen, setChosen] = useState(first);
	const [open, setOpen] = useState<string>();
	const [search, setSearch] = useState("");
	const none = () => setChosen([]);
	const found = BILLS.filter(({ id, customer }) =>
		`${id} ${customer}`.toLowerCase().includes(search.trim().toLowerCase()),
	);
	return (
		<div
			data-look=""
			className="@container/app h-dvh bg-page font-sans text-ink antialiased"
		>
			<Pane
				wide
				title="Invoices"
				search={
					<Search
						label="Search invoices"
						value={search}
						onChange={(next) => {
							grid.setPage(0);
							setSearch(next);
						}}
					/>
				}
				filter={<GridColumnPicker grid={grid} />}
				foot={
					chosen.length > 0 && (
						<>
							<ChosenLine
								chosen={chosen.length}
								total={found.length}
								onAll={() => setChosen(found.map(({ id }) => id))}
								onNone={none}
							/>
							<Actions>
								<Button size="large" label="Archive" onAct={none} />
								<Button
									size="large"
									primary
									label="Mark as paid"
									onAct={none}
								/>
							</Actions>
						</>
					)
				}
			>
				<Grid
					grid={grid}
					items={found}
					size={12}
					usual="Newest first"
					chosen={chosen}
					current={open}
					waiting={waiting}
					warned={({ id }) =>
						id === "2027-0161" ? "The mail came back" : undefined
					}
					actsOf={({ id }) => [
						{
							key: "copy",
							icon: "Copy",
							label: "Copy the link",
							line: "For people with access",
							onAct: () => navigator.clipboard.writeText(id),
						},
						{
							key: "delete",
							icon: "Trash2",
							label: "Delete",
							blocked: "Only a draft can be deleted",
							onAct: () => {},
						},
					]}
					onChosen={setChosen}
					onOpen={setOpen}
				/>
			</Pane>
		</div>
	);
}

export const Usual = () => <Bills />;

export const Chosen = () => (
	<Bills first={["2027-0163", "2027-0161", "2027-0158"]} />
);

export const Waiting = () => <Bills waiting />;
