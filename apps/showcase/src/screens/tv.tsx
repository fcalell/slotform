import { Gate } from "@slotform/react-ui/components/gate";
import { Pane } from "@slotform/react-ui/components/pane";
import { type Row, Section } from "@slotform/react-ui/components/section";
import { Panes } from "@slotform/react-ui/components/shell";
import { Stats } from "@slotform/react-ui/components/stats";
import type { RowMark, StatSpec } from "@slotform/ui-core/descriptors";
import { useLayoutEffect } from "react";
import { applyMode, askedMode } from "./view.tsx";

const TODAY: readonly StatSpec[] = [
	{ label: "Deployed", value: 14 },
	{ label: "Failed", value: 1 },
	{ label: "Queued", value: 0 },
	{ label: "Rolled back", value: 2 },
];

const NEEDS: readonly StatSpec[] = [
	{ label: "Awaiting review", value: 32 },
	{ label: "In progress", value: 22 },
];
const URGENT: readonly StatSpec[] = [{ label: "Urgent", value: 3 }];

function useDarkUnlessAsked() {
	useLayoutEffect(() => applyMode(askedMode("dark")), []);
}

export function Tv() {
	useDarkUnlessAsked();
	return (
		<main className="flex flex-col h-screen">
			<Panes distance="room" title="Deploys">
				<Pane>
					<Stats items={TODAY} />
					<Stats items={NEEDS} />
					<Stats items={URGENT} />
				</Pane>
			</Panes>
		</main>
	);
}

const GLYPHS = ["GitBranch", "Server", "Eye"] as const;
const WORK = [
	"Deploy web",
	"Build the worker",
	"Migrate the database",
	"Watch the checkout",
	"Rotate the keys",
	"Publish the docs",
] as const;
const REPOS = ["web", "worker", "billing", "docs"] as const;

const LONG_META = "raised from the nightly migration of the ledger tables";
const PATH =
	"apps/web/src/routes/settings/billing/invoices/refreshTokenRotation.ts";
const OUTSIDE: RowMark = {
	flag: "Globe",
	label: "Outside content",
	words: false,
};
const BOARD: Row[] = Array.from({ length: 30 }, (_, at): Row => {
	const waiting = at % 3 === 0;
	const asks = at % 5 === 4;
	const quiet = at === 1;
	return {
		key: `work-${at}`,
		leading: { icon: GLYPHS[at % GLYPHS.length] ?? "GitBranch" },
		title: `${WORK[at % WORK.length]} ${at + 1}`,
		facts: [
			...(quiet
				? []
				: [
						asks
							? { tone: "attention" as const, label: "Needs your approval" }
							: at % 7 === 6
								? { tone: "running" as const, label: "" }
								: waiting
									? { tone: "waiting" as const, label: "In review" }
									: { tone: "running" as const, label: "Running" },
					]),
			...(quiet || (waiting && !asks) ? [OUTSIDE] : []),
			REPOS[at % REPOS.length] ?? "web",
			"Ana Ruiz",
			...(asks ? [at === 4 ? { code: PATH } : LONG_META] : []),
		],
		trailing: { value: `${at + 2} min` },
	};
});

export function TvBoard() {
	useDarkUnlessAsked();
	return (
		<main className="flex flex-col h-screen">
			<Panes distance="room" title="Now">
				<Pane>
					<Stats items={NEEDS} />
					<Section items={BOARD} />
				</Pane>
			</Panes>
		</main>
	);
}

export function TvOffline() {
	useDarkUnlessAsked();
	return (
		<Panes distance="room">
			<Gate
				title="Acme is not answering"
				description={["This screen reconnects by itself."]}
			/>
		</Panes>
	);
}
