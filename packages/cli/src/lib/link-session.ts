import { type ChildProcess, fork } from "node:child_process";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { log } from "@clack/prompts";
import { refresh } from "../commands/link.ts";
import { assertSettled } from "./change.ts";
import { SlotformError } from "./errors.ts";
import { linkBackup } from "./install.ts";
import { subscribe } from "./link-build.ts";
import {
	consumers,
	graphOf,
	type Installation,
	installation,
} from "./link-install.ts";
import { installedRoot } from "./package-info.ts";

export function linkedSession(
	root: string,
	info: Installation,
	argv: string[],
	env: NodeJS.ProcessEnv,
) {
	const cwd = process.cwd();
	assertSettled(cwd);
	const { names, projects } = consumers(root, env);
	const failure = join(linkBackup(root), "failure");
	const checkout = info.checkout;
	let active: ChildProcess | undefined;
	let stopping = false;
	let restarting = false;
	function launch() {
		const dir = installedRoot("@slotform/cli", cwd);
		if (!dir)
			throw new SlotformError(
				"The linked CLI is not installed.",
				"LINK_FAILED",
			);
		const child = fork(join(dir, "dist/cli.js"), argv, {
			env: { ...env, SLOTFORM_LINK_PARENT: String(process.pid) },
			stdio: "inherit",
		});
		active = child;
		child.once("exit", (code, signal) => {
			active = undefined;
			if (restarting && !stopping) {
				restarting = false;
				launch();
				return;
			}
			close();
			process.exitCode =
				code ?? (signal === "SIGINT" || signal === "SIGTERM" ? 0 : 1);
		});
	}
	function failed(reason: string) {
		log.error(`${reason}\nKeeping the last successful Slotform installation.`);
		writeFileSync(failure, reason);
		if (!active && !stopping) launch();
	}
	const close = subscribe(checkout, names, env, "watch", (message) => {
		if (stopping) return;
		if ("error" in message) {
			failed(message.error);
			return;
		}
		try {
			const current = installation(root);
			if (current?.checkout !== checkout)
				throw new Error("The link changed; restart development.");
			const { packages } = message;
			const changed =
				!isDeepStrictEqual(current.packages, packages) ||
				current.graph !== graphOf(root, projects, checkout, packages);
			if (changed) refresh(root, checkout, projects, packages, env);
			if (existsSync(failure)) rmSync(failure);
			if (!active) launch();
			else if (changed || !isDeepStrictEqual(info.packages, packages)) {
				log.step("Slotform updated. Restarting development.");
				restarting = true;
				active.kill("SIGTERM");
			}
			info = { ...current, packages };
		} catch (error) {
			failed(error instanceof Error ? error.message : String(error));
		}
	});
	for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const)
		process.once(signal, () => {
			stopping = true;
			close();
			active?.kill(signal);
		});
	log.info(`Following Slotform at ${checkout}`);
}
