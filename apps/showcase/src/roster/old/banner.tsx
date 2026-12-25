import { Banner } from "@slotform/react-ui/components/old/banner";
import { useEffect, useState } from "react";
import { expect } from "storybook/test";
import { type Examples, LATER_MS } from "../example.ts";
import { blockedLink, heardNothing, heardOnce, listen } from "../host.ts";

function Settling() {
	const [done, setDone] = useState(false);
	const [until] = useState(() => new Date(Date.now() + 4 * 60_000));
	useEffect(() => {
		const timer = setTimeout(() => setDone(true), LATER_MS);
		return () => clearTimeout(timer);
	}, []);
	return done ? (
		<Banner tone="done" sentence="Deployed a1f9c3e to production" />
	) : (
		<Banner
			tone="running"
			sentence="Deploying a1f9c3e from main"
			until={until}
		/>
	);
}

export const examples = {
	notice: {
		rest: () => (
			<Banner
				tone="attention"
				sentence="Build images change on Oct 12: Node 20 leaves the list."
				act={{ label: "Read more", onAct: () => {} }}
			/>
		),
	},
	failed: {
		rest: () => (
			<Banner
				tone="failed"
				sentence={[
					"The build failed at Install: ",
					{ code: "wrangler 4.12" },
					" needs Node 20.",
				]}
				act={{ label: "Redeploy", onAct: () => {} }}
			/>
		),
		disabled: () => (
			<Banner
				tone="failed"
				sentence={[
					"The build failed at Install: ",
					{ code: "wrangler 4.12" },
					" needs Node 20.",
				]}
				act={{
					label: "Redeploy",
					blocked: "Another deploy of main is running.",
					onAct: () => {},
				}}
			/>
		),
	},
	deploying: {
		rest: () => (
			<Banner
				tone="running"
				sentence="Deploying a1f9c3e from main"
				act={{ label: "Cancel", onAct: () => {} }}
			/>
		),
		pending: {
			render: () => (
				<Banner
					tone="running"
					sentence="Deploying a1f9c3e from main"
					until={new Date(Date.now() + 4 * 60_000)}
					act={{ label: "Cancel", onAct: () => {} }}
				/>
			),
			play: async () => {
				const listening = listen();
				await heardNothing(listening, 2500);
				listening.stop();
			},
		},
	},
	settling: {
		active: {
			render: () => <Settling />,
			play: async () => {
				const listening = listen();
				await heardOnce(listening, "Deployed a1f9c3e to production");
				await expect(listening.heard()).toHaveLength(1);
				listening.stop();
			},
		},
	},
	"blocked-link": {
		rest: {
			render: () => (
				<Banner
					tone="active"
					sentence="A newer version of the agent is ready."
					act={{
						label: "Review changes",
						href: "/agents/review",
						blocked: "Only an owner can review agent changes.",
					}}
				/>
			),
			play: blockedLink("Review changes", /Only an owner/),
		},
	},
} satisfies Examples;
