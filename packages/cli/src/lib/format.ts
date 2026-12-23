import { relative } from "node:path";
import { runChild } from "./child.ts";
import { SlotformError } from "./errors.ts";

export function formatWritten(
	dir: string,
	files: readonly string[],
	env: NodeJS.ProcessEnv,
): void {
	if (files.length === 0) return;
	const result = runChild(
		"pnpm",
		[
			"exec",
			"biome",
			"check",
			"--write",
			"--files-ignore-unknown=true",
			"--no-errors-on-unmatched",
			...files,
		],
		{ cwd: dir, stdio: "inherit", env },
	);
	if (!result.ok) {
		throw new SlotformError(
			`biome check failed on the scaffold (${result.ending}).`,
			"INIT_FORMAT_FAILED",
		);
	}
}

export function formattedSource(
	dir: string,
	path: string,
	source: string,
	env: NodeJS.ProcessEnv,
): string {
	const result = runChild(
		"pnpm",
		[
			"exec",
			"biome",
			"check",
			"--write",
			"--linter-enabled=false",
			`--stdin-file-path=${relative(dir, path)}`,
		],
		{ cwd: dir, input: joinedImports(source), env },
	);
	if (!result.ok) {
		throw new SlotformError(
			`Biome could not format the edited ${relative(dir, path)}; nothing was changed.\n${result.stderr || result.stdout}`,
			"FORMAT_FAILED",
		);
	}
	return result.stdout;
}

function joinedImports(source: string): string {
	const lines = source.split("\n");
	const head: string[] = [];
	let index = 0;
	let open = false;
	for (; index < lines.length; index++) {
		const line = lines[index] ?? "";
		if (open || /^import\b/.test(line)) {
			head.push(line);
			open = !/["'];?\s*$/.test(line);
			continue;
		}
		if (line.trim() !== "") break;
	}
	if (head.length === 0) return source;
	return [...head, "", ...lines.slice(index)].join("\n");
}
