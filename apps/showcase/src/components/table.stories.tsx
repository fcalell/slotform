import { Table } from "@slotform/react-ui/components/table";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Table",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => (
	<Sheet>
		<Table
			head={["Model", "Price", "Noise", "Delivery"]}
			best={1}
			rows={[
				["Aerotherm 8", "€9,800", "42 dB", "3 weeks"],
				["Nordvik 6", "€8,450", "35 dB", "10 days"],
				["Halden Compact", "€7,900", "47 dB", "6 weeks"],
			]}
		/>
		<Table
			head={["Keep", "Space", "Goes back", "Runs", "Checked", "Costs"]}
			rows={[
				["Last copy only", "212 GB", "One day", "Nightly", "Weekly", "€2.10"],
				["30 days", "231 GB", "One month", "Nightly", "Weekly", "€2.40"],
				["One year", "390 GB", "One year", "Nightly", "Monthly", "€4.00"],
			]}
		/>
		<Table
			head={["Way", "What speaks for it", "What speaks against it", "Costs"]}
			rows={[
				[
					"A box in the hall",
					"It is there at once, and nobody has to carry anything up the stairs.",
					"It takes the place of the coats.",
					"€120",
				],
				["A shelf", "It is cheap.", "It needs a wall that holds it.", "€45"],
			]}
		/>
	</Sheet>
);
