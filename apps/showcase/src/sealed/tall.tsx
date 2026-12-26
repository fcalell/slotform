import { Columns } from "@slotform/react-ui/components/columns";
import { Menu } from "@slotform/react-ui/components/menu";
import { ControlRow, Group } from "@slotform/react-ui/components/row";
import { seal } from "@slotform/react-ui/lib/sealed";

const MONTHS = ["January", "February", "March", "April", "May", "June"];
const LIGHTS = [
	"Bathroom",
	"Bedroom",
	"Garage",
	"Garden",
	"Hall",
	"Kitchen",
	"Porch",
];

seal(
	<div className="grid gap-8">
		<Columns
			title="Hours on in a day"
			columns={MONTHS.map((name, at) => ({
				name,
				short: name.slice(0, 3),
				value: (at * 5) % 7,
			}))}
			format={String}
		/>
		<Group title="Lights">
			{LIGHTS.map((light) => (
				<ControlRow key={light} icon="Lightbulb" title={light} fact="Off">
					<Menu
						label={`More for ${light}`}
						items={[
							{
								key: "on",
								icon: "Power",
								label: "Turn on",
								onAct: () => {},
							},
							{
								key: "remove",
								icon: "Trash2",
								label: "Remove light",
								line: "It leaves this room.",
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
