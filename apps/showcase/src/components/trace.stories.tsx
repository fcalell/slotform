import { Trace } from "@slotform/react-ui/components/trace";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Trace",
	parameters: { layout: "fullscreen" },
};

const VALUES = [
	19.5, 19.2, 19, 18.8, 18.9, 19.4, 20.3, 21, 21.4, 21.2, 20.9, 21.1, 21.5,
];

const hourOf = (index: number) => `${String(index * 2).padStart(2, "0")}:00`;

export const Usual = () => (
	<Sheet>
		<Trace title="Last 24 hours" values={VALUES} unit="°" nameOf={hourOf} />
		<Trace
			title="It did not change"
			values={[4, 4, 4, 4]}
			unit="%"
			nameOf={hourOf}
		/>
	</Sheet>
);
