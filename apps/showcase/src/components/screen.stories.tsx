import { Columns } from "@slotform/react-ui/components/columns";
import { Digits } from "@slotform/react-ui/components/digits";
import { Icon } from "@slotform/react-ui/components/icon";
import { Working } from "@slotform/react-ui/components/progress";
import { Group, Note, Row } from "@slotform/react-ui/components/row";
import {
	Screen,
	ScreenClock,
	ScreenField,
	ScreenNote,
	ScreenPage,
} from "@slotform/react-ui/components/screen";

import { Stats } from "@slotform/react-ui/components/stats";
import { Table } from "@slotform/react-ui/components/table";

export default {
	title: "Components/Screen",
	parameters: { layout: "fullscreen" },
};

const MONTHS = [410, 520, 545, 470, 380, 450].map((value, at) => {
	const name = [
		"November",
		"December",
		"January",
		"February",
		"March",
		"April",
	][at];
	return { name: name ?? "", short: (name ?? "").slice(0, 3), value };
});

const Used = () => (
	<Columns
		tall
		title="Last six months"
		columns={MONTHS}
		format={(value) => `${value} kWh`}
	/>
);

const MARK = <Icon name="House" />;

export const Page = () => (
	<Screen>
		<ScreenPage
			title="Electricity in April"
			clock="09:05"
			foot="Until 10:05"
			call="Stead needs you"
			aside
		>
			<Used />
			<Note icon="Info" title="The tumble dryer used the most">
				<p>It ran 31 times in April and 10 times in March.</p>
			</Note>
		</ScreenPage>
	</Screen>
);

export const Full = () => (
	<Screen>
		<ScreenPage title="Electricity" clock="09:05" foot="Until 10:05" aside>
			<Stats
				stats={[
					{ name: "April", value: "450 kWh" },
					{ name: "Cost", value: "€135" },
					{ name: "Against March", value: "+€21" },
				]}
			/>
			<Used />
			<Group title="April against March">
				<Table
					head={["Use", "March", "April", "Change"]}
					rows={[
						["Laundry", "56 kWh", "176 kWh", "+120"],
						["Kitchen", "80 kWh", "82 kWh", "+2"],
						["Everything else", "72 kWh", "72 kWh", "0"],
						["Heating", "172 kWh", "120 kWh", "−52"],
					]}
					best={0}
				/>
			</Group>
		</ScreenPage>
	</Screen>
);

export const OnePart = () => (
	<Screen>
		<ScreenPage title="Electricity" clock="09:05" foot="Until you stop it">
			<Used />
		</ScreenPage>
	</Screen>
);

export const Clock = () => (
	<Screen>
		<ScreenClock
			clock="09:05"
			day="Thursday 13 May"
			mark={MARK}
			foot="Nothing is shown here"
		/>
	</Screen>
);

export const ClockAndRows = () => (
	<Screen>
		<ScreenClock
			clock="09:05"
			day="Thursday 13 May"
			mark={MARK}
			foot="Nothing is shown here"
			call="Stead needs you"
		>
			<Group>
				<Row icon="CloudRain" title="Rain" fact="From 14:00" />
				<Row icon="Thermometer" title="Living room" fact="21.5°" />
			</Group>
		</ScreenClock>
	</Screen>
);

export const Asks = () => (
	<Screen>
		<ScreenNote
			icon={MARK}
			title="Sign in this TV"
			line="Type the code that your phone or computer shows."
		>
			<ScreenField label="Code" act="Continue" onSend={() => {}} />
		</ScreenNote>
	</Screen>
);

export const Approve = () => (
	<Screen>
		<ScreenNote
			icon={MARK}
			title="Approve this TV on your phone"
			line="Approve it only if your phone shows the same number."
		>
			<Digits code="48 27" />
		</ScreenNote>
	</Screen>
);

export const Lost = () => (
	<Screen>
		<ScreenNote
			icon={<Working />}
			title="The server does not answer"
			line="This screen reconnects by itself."
		/>
	</Screen>
);
