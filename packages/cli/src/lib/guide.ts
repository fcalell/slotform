import { existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import type { GuideEntry } from "../specs.ts";
import { GENERATED_DIR } from "./generated-dir.ts";

export const GUIDE_PATH = `${GENERATED_DIR}/guide.md`;

export const cliGuide: readonly { page: string; trigger: string }[] = [
	{
		page: "provided",
		trigger: "Shaping, scoping or estimating a feature",
	},
	{
		page: "config",
		trigger: "Adding a plugin or changing an option in `slotform.config.ts`",
	},
	{
		page: "commands",
		trigger:
			"Running a `slotform` command, or deciding which one a change needs",
	},
	{
		page: "shortfall",
		trigger:
			"A part the app needs that Slotform lacks: a component, variant, token, option or procedure feature",
	},
];

function installedAt(pkg: string, cwd: string): string | null {
	for (let at = cwd; ; at = dirname(at)) {
		const root = join(at, "node_modules", pkg);
		if (existsSync(join(root, "package.json"))) return root;
		if (dirname(at) === at) return null;
	}
}

export interface MissingGuide {
	entry: GuideEntry;
	reason: string;
}

export interface Guide {
	content: string;
	missing: MissingGuide[];
}

export function renderGuide(
	entries: readonly GuideEntry[],
	cwd: string,
): Guide {
	const domains = new Map<string, string[]>();
	const missing: MissingGuide[] = [];
	const seen = new Set<string>();
	for (const e of entries) {
		const key = `${e.package}/${e.page}`;
		if (seen.has(key)) continue;
		seen.add(key);
		const root = installedAt(e.package, cwd);
		if (root === null) {
			missing.push({
				entry: e,
				reason: `${e.package} is not installed where this project resolves it`,
			});
			continue;
		}
		const page = join(root, "guide", `${e.page}.md`);
		if (!existsSync(page)) {
			missing.push({
				entry: e,
				reason: `the installed ${e.package} at ${relative(cwd, root)} ships no guide/${e.page}.md`,
			});
			continue;
		}
		const lines = domains.get(e.domain) ?? [];
		lines.push(`- ${e.trigger} → ${relative(cwd, page)}`);
		domains.set(e.domain, lines);
	}
	const sections = [...domains].map(
		([domain, lines]) => `## ${domain}\n\n${lines.join("\n")}\n`,
	);
	const gaps =
		missing.length === 0
			? []
			: [
					`## Missing pages\n\nThese tasks have no page in this install. Run \`pnpm install\`, then \`slotform generate\`; a page still listed here is missing from the package itself, so report it to the package's owner.\n\n${missing
						.map(
							({ entry, reason }) =>
								`- ${entry.trigger} (${entry.package}, page \`${entry.page}\`): ${reason}`,
						)
						.join("\n")}\n`,
				];
	return {
		content: [
			"Slotform's guide at this project's pin: each line says when to open a page, then the page. Open only the page the step in hand needs.\n",
			...sections,
			...gaps,
		].join("\n"),
		missing,
	};
}
