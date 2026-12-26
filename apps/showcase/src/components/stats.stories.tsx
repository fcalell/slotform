import { Group } from "@slotform/react-ui/components/row";
import { Meter, Stats } from "@slotform/react-ui/components/stats";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Stats",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => (
	<Sheet>
		<Stats
			stats={[
				{ name: "This month", value: "€18.40" },
				{ name: "Expected", value: "€41.00", note: "€9 more than April" },
				{ name: "Monthly limit", value: "€60.00" },
			]}
		/>
		<Group title="Part of a limit">
			<div className="grid gap-4 py-2">
				<Meter label="Used of the limit" value={0.31} />
				<Meter label="Used of the limit" value={1.2} full />
			</div>
		</Group>
	</Sheet>
);
