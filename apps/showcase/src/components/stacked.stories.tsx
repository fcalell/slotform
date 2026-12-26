import { Stacked } from "@slotform/react-ui/components/stacked";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Stacked",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => (
	<Sheet>
		<Stacked
			title="Cost by week"
			parts={["Building", "Checking", "Everything else"]}
			columns={[
				{ name: "Week of 12 April", short: "12 Apr", values: [6.2, 2.1, 1.4] },
				{ name: "Week of 19 April", short: "19 Apr", values: [7.4, 2.6, 0.9] },
				{ name: "Week of 26 April", short: "26 Apr", values: [5.1, 3.8, 1.2] },
				{ name: "Week of 3 May", short: "3 May", values: [8.3, 3.1, 1.9] },
				{ name: "This week", short: "Now", values: [4.6, 1.7, 0.8] },
			]}
			format={(value) => `€${value.toFixed(2)}`}
		/>
	</Sheet>
);
