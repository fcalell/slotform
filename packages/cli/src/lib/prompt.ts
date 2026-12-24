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
import { approve } from "./approval.ts";
import type { CommandContext } from "./create-plugin.ts";
import { CancelledError, SlotformError } from "./errors.ts";

function unwrap<T>(value: T | typeof CANCEL_SYMBOL): T {
	if (isCancel(value)) {
		cancel("Cancelled.");
		throw new CancelledError();
	}
	return value;
}

export async function ask(
	message: string,
	defaultValue?: string,
): Promise<string> {
	return unwrap(await text({ message, defaultValue }));
}

export async function confirm(
	message: string,
	opts?: { default?: boolean },
): Promise<boolean> {
	return unwrap(
		await clackConfirm({ message, initialValue: opts?.default ?? false }),
	);
}

export async function approveShown(
	question: string,
	{ yes, unattended }: { yes: boolean; unattended: string },
): Promise<void> {
	if (yes) return;
	if (process.stdin.isTTY !== true)
		throw new SlotformError(unattended, "CONFIRMATION_REQUIRED");
	await approve({ confirm }, question);
}

interface Choice<T> {
	label: string;
	value: T;
}

async function selectOne<T>(
	message: string,
	options: readonly Choice<T>[],
	opts?: { default?: T },
): Promise<T> {
	const initial = options.find((o) => o.value === opts?.default);
	const choice = await select({
		message,
		options: options.map((o) => ({ value: o, label: o.label })),
		initialValue: initial,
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
		const unanswered = (msg: string): never => {
			throw new SlotformError(
				`"${msg}" needs an answer, and there is no terminal to ask it in. Run the command in a terminal, or write the option into slotform.config.ts.`,
				"ANSWER_REQUIRED",
			);
		};
		return {
			text: async (msg: string, opts?: { default?: string }) =>
				opts?.default ?? unanswered(msg),
			confirm: async (_msg: string, opts?: { default?: boolean }) =>
				opts?.default ?? false,
			select: async <T>(
				msg: string,
				_opts: { label: string; value: T }[],
				pick?: { default?: T },
			): Promise<T> =>
				pick?.default === undefined ? unanswered(msg) : pick.default,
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
