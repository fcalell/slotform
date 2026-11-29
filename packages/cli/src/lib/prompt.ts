import {
	type CANCEL_SYMBOL,
	cancel,
	confirm as clackConfirm,
	isCancel,
	log,
	multiselect,
	select,
	text,
} from "@clack/prompts";
import type { CommandContext } from "./create-plugin.ts";

function unwrap<T>(value: T | typeof CANCEL_SYMBOL): T {
	if (isCancel(value)) {
		cancel("Cancelled.");
		process.exit(0);
	}
	return value;
}

export async function ask(
	message: string,
	defaultValue?: string,
): Promise<string> {
	return unwrap(await text({ message, defaultValue }));
}

export async function confirm(message: string): Promise<boolean> {
	return unwrap(await clackConfirm({ message, initialValue: false }));
}

interface Choice<T> {
	label: string;
	value: T;
}

async function selectOne<T>(
	message: string,
	options: readonly Choice<T>[],
): Promise<T> {
	const choice = await select({
		message,
		options: options.map((o) => ({ value: o, label: o.label })),
	});
	return unwrap(choice).value;
}

export async function multi<T>(
	message: string,
	options: readonly Choice<T>[],
): Promise<T[]> {
	const choices = await multiselect({
		message,
		options: options.map((o) => ({ value: o, label: o.label })),
	});
	return unwrap(choices).map((o) => o.value);
}

export async function choose<T extends string>(
	message: string,
	options: readonly [T, ...T[]],
): Promise<T> {
	return selectOne(
		message,
		options.map((v) => ({ value: v, label: v })),
	);
}

export function createLogContext(): CommandContext<unknown>["log"] {
	return {
		info: (msg: string) => log.info(msg),
		warn: (msg: string) => log.warn(msg),
		success: (msg: string) => log.success(msg),
		error: (msg: string) => log.error(msg),
	};
}

interface PromptContextOptions {
	nonInteractive?: boolean;
}

/**
 * Shared `prompt` adapter backed by `@clack/prompts`.
 */
export function createPromptContext(
	options: PromptContextOptions = {},
): CommandContext<unknown>["prompt"] {
	if (options.nonInteractive) {
		return {
			text: async (_msg: string, opts?: { default?: string }) =>
				opts?.default ?? "",
			confirm: async () => false,
			select: async <T>(
				_msg: string,
				opts: { label: string; value: T }[],
			): Promise<T> => {
				const first = opts[0];
				if (!first) {
					throw new Error(
						"select() called with no options in non-interactive mode",
					);
				}
				return first.value;
			},
			multiselect: async <T>(): Promise<T[]> => [],
		};
	}

	return {
		text: async (msg: string, opts?: { default?: string }) =>
			ask(msg, opts?.default),
		confirm,
		select: selectOne,
		multiselect: multi,
	};
}
