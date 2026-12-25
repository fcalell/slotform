import { Prose } from "@slotform/react-ui/components/old/prose";
import type { Examples } from "../example.ts";
import { readIn } from "../reads.ts";

const RELEASE_NOTES = `## What changed

Billing webhooks now go through the queue, so a slow provider no longer holds a request open. Retries back off for up to **six hours** before a webhook is marked failed.

- Invoices show the coupon that applied, and when it expires.
- The audit log can be exported as CSV from **Settings → Audit log**.
- \`ACME_WEBHOOK_TIMEOUT\` is gone; the queue sets its own limits.

> A webhook that failed before this deploy is not retried. Resend it from the invoice.`;

const RUNBOOK = `## Roll back a deploy

1. Open the deploy that is live and choose **Roll back**.
2. Pick the deploy to return to. Only deploys from the last 30 days are kept.
3. Wait for the health check to pass, then tell the team in #incidents.

### From the terminal

\`\`\`
acme deploys rollback --project api --to dpl_8e40
\`\`\`

Read [the incident guide](https://docs.acme.dev/incidents) before you roll back a database migration.`;

export const examples = {
	releaseNotes: {
		rest: () => <Prose markdown={RELEASE_NOTES} />,
		loading: () => (
			<Prose
				markdown={readIn("prose/release-notes", "loading", RELEASE_NOTES, "")}
			/>
		),
	},
	runbook: {
		rest: () => <Prose markdown={RUNBOOK} />,
	},
} satisfies Examples;
