import { Columns } from "@slotform/react-ui/components/columns";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Columns",
	parameters: { layout: "fullscreen" },
};

const DAYS = [1.2, 0.4, 2.8, 1.9, 0, 0.7, 3.1, 2.2, 1.6, 0.9, 2.4, 1.3];

const LONG = Array.from(
	{ length: 31 },
	(_, index) => DAYS[index % DAYS.length],
);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map(
	(short, index) => ({ name: short, short, value: 410 - index * 47 }),
);

export const Usual = () => (
	<Sheet>
		<Columns
			title="Each day"
			columns={DAYS.map((value, index) => ({
				name: `${index + 1} May`,
				short: String(index + 1),
				value,
			}))}
			format={(value) => `€${value.toFixed(2)}`}
		/>
		<Columns
			title="A whole month"
			columns={LONG.map((value = 0, index) => ({
				name: `${index + 1} May`,
				short: String(index + 1),
				value,
			}))}
			format={(value) => `€${value.toFixed(2)}`}
		/>
		<Columns
			tall
			title="Last six months"
			columns={MONTHS}
			format={(value) => `${value} kWh`}
		/>
	</Sheet>
);
