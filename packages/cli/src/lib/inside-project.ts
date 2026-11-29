import { isAbsolute, relative, resolve, sep } from "node:path";
import { SlotformError } from "./errors.ts";

export function leaves(rel: string): boolean {
	return rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel);
}

export function insideProject(cwd: string, path: string): string {
	const absolute = resolve(cwd, path);
	const rel = relative(cwd, absolute);
	if (rel === "" || leaves(rel)) {
		throw new SlotformError(
			`Refusing path "${path}": it is not inside the project (${cwd}).`,
			"PATH_OUTSIDE_PROJECT",
		);
	}
	return absolute;
}
