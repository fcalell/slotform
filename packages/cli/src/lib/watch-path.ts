import {
	existsSync,
	type FSWatcher,
	readdirSync,
	statSync,
	watch,
} from "node:fs";
import { dirname, join, sep } from "node:path";

function entriesUnder(target: string): { folders: string[]; files: string[] } {
	const stats = statSync(target, { throwIfNoEntry: false });
	if (!stats) return { folders: [], files: [] };
	if (!stats.isDirectory()) return { folders: [], files: [target] };
	const folders = [target];
	const files: string[] = [];
	for (const entry of readdirSync(target, {
		recursive: true,
		withFileTypes: true,
	})) {
		(entry.isDirectory() ? folders : files).push(
			join(entry.parentPath, entry.name),
		);
	}
	return { folders, files };
}

export function filesUnder(target: string): string {
	return entriesUnder(target).files.sort().join("\n");
}

function nearestFolder(target: string): string {
	let folder = dirname(target);
	while (!existsSync(folder)) folder = dirname(folder);
	return folder;
}

export function watchPath(
	target: string,
	onChange: () => void,
): { close: () => void } {
	const held = new Map<string, FSWatcher>();
	const follow = () => {
		const wanted = new Map<string, string>();
		for (const folder of [
			nearestFolder(target),
			...entriesUnder(target).folders,
		]) {
			const stats = statSync(folder, { throwIfNoEntry: false });
			if (stats) wanted.set(`${folder}\0${stats.ino}`, folder);
		}
		for (const [key, handle] of held) {
			if (wanted.has(key)) continue;
			handle.close();
			held.delete(key);
		}
		for (const [key, folder] of wanted) {
			if (held.has(key)) continue;
			const handle = watch(folder, (_event, filename) => {
				if (filename === null) return;
				const changed = join(folder, filename);
				follow();
				if (
					changed === target ||
					changed.startsWith(`${target}${sep}`) ||
					target.startsWith(`${changed}${sep}`)
				)
					onChange();
			});
			handle.on("error", follow);
			held.set(key, handle);
		}
	};
	follow();
	return {
		close: () => {
			for (const handle of held.values()) handle.close();
			held.clear();
		},
	};
}
