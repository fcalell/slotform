import { Columns } from "@slotform/react-ui/components/columns";
import { Menu } from "@slotform/react-ui/components/menu";
import { ControlRow, Group } from "@slotform/react-ui/components/row";
import { seal } from "@slotform/react-ui/lib/sealed";

const MONTHS = ["January", "February", "March", "April", "May", "June"];
const TOOLS = ["Drill", "Ladder", "Tent", "Saw", "Sander", "Jack", "Wrench"];

seal(
	<div className="grid gap-8">
		<Columns
			title="Lent in a month"
			columns={MONTHS.map((name, at) => ({
				name,
				short: name.slice(0, 3),
				value: (at * 5) % 7,
			}))}
			format={String}
		/>
		<Group title="Tools">
			{TOOLS.map((tool) => (
				<ControlRow key={tool} icon="Wrench" title={tool} fact="At home">
					<Menu
						label={`More for ${tool}`}
						items={[
							{
								key: "lend",
								icon: "HandHelping",
								label: "Lend it",
								onAct: () => {},
							},
							{
								key: "forget",
								icon: "Trash2",
								label: "Forget it",
								line: "It leaves the list.",
								onAct: () => {},
							},
						]}
					/>
				</ControlRow>
			))}
		</Group>
	</div>,
	() => {},
);
