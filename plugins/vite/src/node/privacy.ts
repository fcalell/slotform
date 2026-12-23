import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { SlotformError } from "@slotform/cli/errors";

const SHORTEST_SECRET = 8;

const DEV_ONLY = {
	"the dev-only binding SLOTFORM_DEV": "SLOTFORM_DEV",
	"Vite's dev client": "/@vite/client",
	"React's refresh runtime": "/@react-refresh",
};

function isPrivate(value: string): boolean {
	if (value.length < SHORTEST_SECRET) return false;
	const url = URL.parse(value);
	return url === null || !/^https?:$/.test(url.protocol) || url.password !== "";
}

export function assertPublicClient(
	dir: string,
	declared: ReadonlyArray<{ name: string; devDefault: string }>,
	env: NodeJS.ProcessEnv,
): void {
	const kept = [
		...declared.flatMap(({ name, devDefault }) =>
			[...new Set([env[name], devDefault])]
				.filter((value) => value !== undefined && isPrivate(value))
				.map((value) => ({ what: `the value of ${name}`, text: value })),
		),
		...Object.entries(DEV_ONLY).map(([what, text]) => ({ what, text })),
	];
	const found = readdirSync(dir, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => join(entry.parentPath, entry.name))
		.sort()
		.flatMap((path) => {
			const bytes = readFileSync(path);
			return kept
				.filter(({ text }) => text !== undefined && bytes.includes(text))
				.map(({ what }) => `${relative(dir, path)} holds ${what}`);
		});
	if (found.length === 0) return;
	throw new SlotformError(
		`The built web client is public, and it holds what must stay on the server or in dev:\n${[...new Set(found)].map((line) => `  ${line}`).join("\n")}\nRemove it from the code or the files under public/ that carry it.`,
		"CLIENT_NOT_PUBLIC",
	);
}
