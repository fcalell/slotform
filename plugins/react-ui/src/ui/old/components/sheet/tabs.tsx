import { Tabs } from "@base-ui/react/tabs";
import { StatusDot } from "../../atoms/status/dot.tsx";
import {
	SegmentLabel,
	segmentLook,
	TRACK,
	useReveal,
} from "../picker-segments/index.tsx";

/** One tab of an inspector's `tabs`. */
export interface SheetTab<V extends string = string> {
	/** What choosing it shows. */
	value: V;
	/** Its word, up to the short measure. */
	label: string;
	/** Why the tab needs the viewer while another is shown (a short sentence, read aloud): a failed dot stands after its word. */
	flagged?: string;
}

/** A sheet's views of one subject, under its title and outside its scrolling body: the consumer draws the chosen tab's parts as the sheet's children. */
export interface SheetTabs<V extends string = string> {
	/** What the tabs switch (a short phrase; read aloud, never drawn). */
	label: string;
	/** The tabs in order; only those that apply to the subject. */
	options: readonly SheetTab<V>[];
	/** The chosen tab's value. */
	value: NoInfer<V>;
	/** Hears the tab the viewer chooses. */
	onChange: (value: NoInfer<V>) => void;
}

const ROW = "flex shrink-0 min-w-0";
const MARKED = "flex items-center gap-gap";

/** A sheet's tab track: a tab list on the segment look, a flagged tab marked with a failed dot. Outside the package's exports. */
export function SheetTabTrack({ tabs }: { tabs: SheetTabs }) {
	const track = useReveal(tabs.value);
	return (
		<Tabs.Root
			value={tabs.value}
			onValueChange={(next) => {
				if (typeof next === "string") tabs.onChange(next);
			}}
			className={ROW}
		>
			<Tabs.List
				ref={track}
				aria-label={tabs.label}
				activateOnFocus
				className={TRACK}
			>
				{tabs.options.map((tab) => {
					const chosen = tab.value === tabs.value;
					return (
						<Tabs.Tab
							key={tab.value}
							value={tab.value}
							className={segmentLook(chosen)}
						>
							<span className={MARKED}>
								<SegmentLabel chosen={chosen} label={tab.label} />
								{tab.flagged ? (
									<StatusDot tone="failed" label={tab.flagged} />
								) : null}
							</span>
						</Tabs.Tab>
					);
				})}
			</Tabs.List>
		</Tabs.Root>
	);
}
