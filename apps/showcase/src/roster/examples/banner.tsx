import { Banner } from "@slotform/react-ui/components/banner";
import type { Examples } from "../example.ts";
import { blockedLink } from "../host.ts";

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
		pending: () => (
			<Banner
				tone="running"
				sentence="Deploying a1f9c3e from main"
				until={new Date(Date.now() + 4 * 60_000)}
				act={{ label: "Cancel", onAct: () => {} }}
			/>
		),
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
