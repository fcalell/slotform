import { Columns } from "@slotform/react-ui/components/columns";
import { Digits } from "@slotform/react-ui/components/digits";
import { Icon } from "@slotform/react-ui/components/icon";
import { Working } from "@slotform/react-ui/components/progress";
import { Prose } from "@slotform/react-ui/components/prose";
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
			call="The app needs you"
			aside
		>
			<Used />
			<Note icon="Info" title="The tumble dryer used the most">
				<p>It ran 31 times in April and 10 times in March.</p>
			</Note>
		</ScreenPage>
	</Screen>
);

const DAYS = Array.from({ length: 24 }, (_, at) => ({
	name: `${at + 1} April`,
	value: `${12 + ((at * 7) % 9)} kWh`,
}));

export const Long = () => (
	<Screen>
		<ScreenPage
			title="Electricity, day by day"
			clock="09:05"
			foot="Until 10:05"
		>
			<Group title="April">
				{DAYS.map(({ name, value }) => (
					<Row key={name} icon="Zap" title={name} fact={value} />
				))}
			</Group>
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

const REPORT = `### The short answer

A heat pump in a solid-wall house built before 1970 costs less to run than a gas boiler when the tariff is a heat pump tariff and the radiators were sized for a lower flow temperature. On the standard tariff the running cost is about equal.

### What the installation needs

The installer makes a survey of every room, because the heat loss of solid walls decides the size of the unit. A grant of several thousand pounds is paid to the installer, not to the owner, and takes the amount from the quote. The outdoor unit must stay under the noise limit at the nearest boundary, which in most gardens means a position at the side of the house, not at the back.

### What argues against it

A new gas boiler costs a third of a heat pump before the grant, and the difference is paid back in eleven years at the current prices, a figure that moves with the tariff.`;

export const LongText = () => (
	<Screen>
		<ScreenPage
			title="A heat pump in a solid-wall house"
			clock="09:05"
			foot="Until 10:05"
			aside
		>
			<Group title="Report">
				<Prose text={REPORT} />
			</Group>
			<Group title="Coverage">
				<Prose text="Partial coverage: one source was not read and one was cut short. The report claims only what was read." />
				<Row
					icon="Globe"
					title="pages.example/heat/boilers"
					line="pages.example answered 404."
				/>
			</Group>
			<Group title="Sources">
				<Row
					icon="Globe"
					title="What a heat pump costs to run"
					line="The running cost per kilowatt hour on each tariff, and the flow temperature the radiators need for the figure to hold"
					fact="07:11"
				/>
				<Row
					icon="Globe"
					title="Installation guide"
					line="Grant rules, noise limits and the survey"
					fact="07:11"
				/>
				<Row
					icon="Globe"
					title="Noise limits for outdoor units"
					line="Read in part"
					fact="07:12"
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
			call="The app needs you"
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
