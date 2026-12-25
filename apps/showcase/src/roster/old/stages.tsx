import { Stages } from "@slotform/react-ui/components/old/stages";
import type { Stage } from "@slotform/ui-core/descriptors";
import type { Examples } from "../example.ts";
import { readIn } from "../reads.ts";

const DEPLOYING: Stage[] = [
	{ label: "Queued", state: "done", at: "2026-11-29T18:40:12Z" },
	{ label: "Build", state: "done", at: "2026-11-29T18:40:31Z" },
	{ label: "Upload assets", state: "current", at: "2026-11-29T18:42:05Z" },
	{ label: "Health check", state: "later" },
	{ label: "Live", state: "later" },
];

const FAILED: Stage[] = [
	{ label: "Queued", state: "done", at: "2026-11-28T09:25:00Z" },
	{ label: "Build", state: "done", at: "2026-11-28T09:25:40Z" },
	{ label: "Upload assets", state: "later" },
	{ label: "Health check", state: "later" },
	{ label: "Live", state: "later" },
];

const DOMAIN: Stage[] = [
	{ label: "Domain added", state: "done", at: "2026-11-26T10:02:00Z" },
	{ label: "DNS record found", state: "done", at: "2026-11-26T10:19:00Z" },
	{ label: "Certificate issued", state: "done", at: "2026-11-26T10:21:00Z" },
	{ label: "Serving traffic", state: "done", at: "2026-11-26T10:22:00Z" },
];

export const examples = {
	deploying: {
		rest: () => <Stages steps={DEPLOYING} />,
		loading: () => (
			<Stages steps={readIn("stages/deploying", "loading", DEPLOYING, [])} />
		),
	},
	failedDeploy: {
		rest: () => (
			<Stages
				steps={FAILED}
				ended={{
					label: "Upload failed",
					reason: "The assets bucket refused the upload: quota reached.",
				}}
			/>
		),
	},
	domainVerified: {
		rest: () => <Stages steps={DOMAIN} />,
	},
} satisfies Examples;
