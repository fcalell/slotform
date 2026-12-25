import { Code } from "@slotform/react-ui/components/old/code";
import type { Examples } from "../example.ts";
import { readIn } from "../reads.ts";

const BUILD_LOG = [
	"$ pnpm install --frozen-lockfile",
	"Lockfile is up to date, resolution step is skipped",
	"Packages: +1284",
	"$ pnpm build",
	"vite v6.3.5 building for production...",
	"✓ 412 modules transformed.",
	"dist/index.html                  0.62 kB │ gzip:  0.38 kB",
	"dist/assets/index-4f1c9a2b.css  38.20 kB │ gzip:  7.91 kB",
	"dist/assets/index-b83e0d17.js  241.77 kB │ gzip: 76.03 kB",
	"✓ built in 6.42s",
	"Uploading 3 files to https://api.acme.dev/deploys/dpl_8f2a/assets",
	"Deploy dpl_8f2a is live at https://api.acme.dev",
].join("\n");

const RECOVERY_CODES = [
	"4f9k-2m8x",
	"q7wd-3n1c",
	"z8r2-v6tp",
	"m3jh-9b4e",
	"t5yl-0a7s",
	"c2pu-8k6w",
].join("\n");

const WRANGLER = [
	'name = "acme-api"',
	'main = "src/worker.ts"',
	'compatibility_date = "2026-11-01"',
	"",
	"[[d1_databases]]",
	'binding = "DB"',
	'database_name = "acme-production"',
].join("\n");

export const examples = {
	buildLog: {
		rest: () => <Code text={BUILD_LOG} tail={6} copy />,
		loading: () => (
			<Code
				text={readIn("code/build-log", "loading", BUILD_LOG, "")}
				tail={6}
				copy
			/>
		),
	},
	recoveryCodes: {
		rest: () => (
			<Code
				title="Recovery codes"
				text={RECOVERY_CODES}
				copy
				download="recovery-codes.txt"
			/>
		),
	},
	config: {
		rest: () => <Code title={{ code: "wrangler.toml" }} text={WRANGLER} copy />,
		loading: () => (
			<Code
				title={{ code: "wrangler.toml" }}
				text={readIn("code/config", "loading", WRANGLER, "")}
				copy
			/>
		),
	},
} satisfies Examples;
