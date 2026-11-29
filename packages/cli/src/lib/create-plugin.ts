import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { z } from "zod";
import type { ScaffoldSpec } from "../ast/index.ts";
import type { AppConfig } from "../config.ts";
import { cliSlots } from "./cli-slots.ts";
import { SlotformError } from "./errors.ts";
import { pluginPackage } from "./first-party.ts";
import { findPackageInfo } from "./package-info.ts";
import type { Contribution, LogContext, Slot } from "./slots.ts";

export interface CallbackMarker<T, R = void | Promise<void>> {
	readonly __type?: T;
	readonly __return?: () => R;
	readonly __optional?: boolean;
}

export type OptionalCallbackMarker<
	T,
	R = void | Promise<void>,
> = CallbackMarker<T, R> & {
	readonly __optional: true;
};

interface CallbackFactory {
	<
		T extends Record<string, unknown>,
		R = void | Promise<void>,
	>(): CallbackMarker<T, R>;
	optional: <
		T extends Record<string, unknown>,
		R = void | Promise<void>,
	>() => OptionalCallbackMarker<T, R>;
}

export const callback: CallbackFactory = Object.assign(
	<
		T extends Record<string, unknown>,
		R = void | Promise<void>,
	>(): CallbackMarker<T, R> => ({}),
	{
		optional: <
			T extends Record<string, unknown>,
			R = void | Promise<void>,
		>(): OptionalCallbackMarker<T, R> => ({ __optional: true }) as const,
	},
);

export interface PromptContext {
	text(msg: string, opts?: { default?: string }): Promise<string>;
	confirm(msg: string): Promise<boolean>;
	select<T>(msg: string, options: { label: string; value: T }[]): Promise<T>;
	multiselect<T>(
		msg: string,
		options: { label: string; value: T }[],
	): Promise<T[]>;
}

export interface CommandContext<TOptions> {
	options: TOptions;
	cwd: string;
	env: NodeJS.ProcessEnv;
	resolve<T>(slot: Slot<T>): Promise<T>;
	generate(): Promise<void>;
	log: LogContext;
	prompt: PromptContext;
}

export interface FlagDefinition {
	type: "boolean" | "string" | "number";
	description: string;
	default?: unknown;
	alias?: string;
}

export interface CommandDefinition<TOptions, TFlags = Record<string, never>> {
	description: string;
	options?: { [K in keyof TFlags]: FlagDefinition };
	handler(ctx: CommandContext<TOptions>, flags: TFlags): Promise<void>;
}

export interface PluginSelf<TSlots, TResolvedOptions> {
	slots: TSlots;
	options: TResolvedOptions;
	app: AppConfig;
}

type ContributionsInput<TSlots, TResolvedOptions> =
	| Contribution<unknown>[]
	| ((self: PluginSelf<TSlots, TResolvedOptions>) => Contribution<unknown>[]);

export interface PluginDefinition<
	TOptions,
	TSlots extends Record<string, Slot<unknown>>,
	TCallbacks extends Record<
		string,
		CallbackMarker<unknown, unknown> | OptionalCallbackMarker<unknown, unknown>
	>,
	TResolvedOptions = TOptions,
> {
	label: string;
	package?: string;

	schema?: z.ZodType<TResolvedOptions, TOptions>;

	requires?:
		| readonly Requirement[]
		| ((options: TResolvedOptions) => readonly Requirement[]);

	slots?: TSlots;

	contributes?: ContributionsInput<TSlots, TResolvedOptions>;

	commands?: Record<
		string,
		CommandDefinition<TResolvedOptions, Record<string, unknown>>
	>;

	callbacks?: TCallbacks;

	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
	gitignore?: readonly string[];

	guide?: readonly { page: string; trigger: string }[];
}

export type Requirement = string | OneOfRequirement;

export interface OneOfRequirement {
	readonly oneOf: readonly [string, string, ...string[]];
}

export interface InternalCliPlugin<TOptions, TSlots, TResolvedOptions> {
	name: string;
	label: string;
	package: string;
	requires: (options: unknown) => readonly Requirement[];
	callbacks: Record<
		string,
		CallbackMarker<unknown, unknown> | OptionalCallbackMarker<unknown, unknown>
	>;
	commands: Record<
		string,
		CommandDefinition<TResolvedOptions, Record<string, unknown>>
	>;
	dependencies: Record<string, string>;
	devDependencies: Record<string, string>;
	gitignore: readonly string[];
	schema?: z.ZodType<TResolvedOptions, TOptions>;
	template(name: string, cwd: string): URL;
	scaffold(name: string, target: string, cwd: string): ScaffoldSpec;
	collect(ctx: CollectCtx<TResolvedOptions>): {
		slots: TSlots;
		contributes: Contribution<unknown>[];
	};
}

export interface CollectCtx<TResolvedOptions> {
	app: AppConfig;
	options: TResolvedOptions;
	cwd: string;
}

type InferCallbackPayloads<
	T extends Record<
		string,
		CallbackMarker<unknown, unknown> | OptionalCallbackMarker<unknown, unknown>
	>,
> = {
	[K in keyof T as T[K] extends { readonly __optional: true }
		? never
		: K]: T[K] extends CallbackMarker<infer P, infer R>
		? (payload: P) => R
		: never;
} & {
	[K in keyof T as T[K] extends { readonly __optional: true }
		? K
		: never]?: T[K] extends CallbackMarker<infer P, infer R>
		? (payload: P) => R
		: never;
};

type KnownKeys<I, T> = unknown extends T
	? I
	: I extends (...args: never[]) => unknown
		? I
		: I extends readonly unknown[]
			? {
					[K in keyof I]: KnownKeys<
						I[K],
						Extract<T, readonly unknown[]>[number]
					>;
				}
			: I extends object
				? {
						[K in keyof I]: K extends keyof Extract<T, object>
							? KnownKeys<I[K], Extract<T, object>[K]>
							: never;
					}
				: I;

export type PluginFactory<
	TName extends string,
	TOptions,
	TSlots extends Record<string, Slot<unknown>>,
	TCallbacks extends Record<
		string,
		CallbackMarker<unknown, unknown> | OptionalCallbackMarker<unknown, unknown>
	>,
	TResolvedOptions = TOptions,
> = (<const I extends TOptions = TOptions>(
	...args: [options: I & KnownKeys<I, TOptions>] | []
) => {
	readonly __plugin: TName;
	readonly __package: string;
	readonly options: NonNullable<TResolvedOptions>;
	readonly __input?: I;
}) & {
	name: TName;
	package: string;
	requires: (options: unknown) => readonly Requirement[];
	slots: TSlots;
	cli: InternalCliPlugin<TOptions, TSlots, TResolvedOptions>;
} & (TCallbacks extends Record<string, never>
		? unknown
		: {
				defineCallbacks: (
					impl: InferCallbackPayloads<TCallbacks>,
				) => InferCallbackPayloads<TCallbacks>;
			});

export function plugin<
	TName extends string,
	TOptions,
	const TSlots extends Record<string, Slot<unknown>> = Record<string, never>,
	TCallbacks extends Record<
		string,
		CallbackMarker<unknown, unknown> | OptionalCallbackMarker<unknown, unknown>
	> = Record<string, never>,
	TResolvedOptions = TOptions,
>(
	name: TName,
	definition: PluginDefinition<TOptions, TSlots, TCallbacks, TResolvedOptions>,
): PluginFactory<TName, TOptions, TSlots, TCallbacks, TResolvedOptions> {
	const pkg = definition.package ?? pluginPackage(name);
	const packageInfo = (cwd: string) => findPackageInfo(pkg, cwd);
	const hasCallbacks =
		definition.callbacks !== undefined &&
		Object.keys(definition.callbacks).length > 0;
	const callbackTarget = `src/worker/plugins/${name}.ts`;
	const declared = definition.requires ?? [];
	const requires = (options: unknown): readonly Requirement[] => {
		if (typeof declared !== "function") return declared;
		const schema = definition.schema;
		return declared(
			schema ? schema.parse(options ?? {}) : (options as TResolvedOptions),
		);
	};

	const template = (templateName: string, cwd: string): URL => {
		const root = packageInfo(cwd)?.root;
		if (!root) {
			throw new SlotformError(
				`Plugin "${name}" attempted to resolve template ${JSON.stringify(templateName)} but its package "${pkg}" could not be located. Ensure it is installed in the consumer workspace.`,
				"PLUGIN_CONFIG_INVALID",
			);
		}
		return new URL(templateName, pathToFileURL(`${join(root, "templates")}/`));
	};

	const _scaffold = (
		templateName: string,
		target: string,
		cwd: string,
	): ScaffoldSpec => ({
		source: template(templateName, cwd),
		target,
		plugin: name,
	});

	const slots = (definition.slots ?? {}) as TSlots;

	function autoContributions(cwd: string): Contribution<unknown>[] {
		const auto: Contribution<unknown>[] = [];

		if (definition.dependencies) {
			const deps = definition.dependencies;
			auto.push(cliSlots.initDeps.contribute(() => ({ ...deps })));
			auto.push(cliSlots.removeDeps.contribute(() => Object.keys(deps)));
		}
		if (definition.devDependencies) {
			const devDeps = definition.devDependencies;
			auto.push(cliSlots.initDevDeps.contribute(() => ({ ...devDeps })));
			auto.push(cliSlots.removeDevDeps.contribute(() => Object.keys(devDeps)));
		}
		if (definition.gitignore && definition.gitignore.length > 0) {
			const entries = [...definition.gitignore];
			auto.push(cliSlots.gitignore.contribute(() => entries));
		}
		if (definition.guide && definition.guide.length > 0) {
			const entries = definition.guide.map((e) => ({
				domain: name,
				package: pkg,
				...e,
			}));
			auto.push(cliSlots.guide.contribute(() => entries));
		}

		const packageExports = packageInfo(cwd)?.exports;
		if (hasCallbacks && packageExports && "./runtime" in packageExports) {
			auto.push(
				cliSlots.initScaffolds.contribute(
					(): ScaffoldSpec => ({
						source: template("callbacks.ts", cwd),
						target: callbackTarget,
						plugin: name,
					}),
				),
			);
			auto.push(cliSlots.removeFiles.contribute(() => callbackTarget));
		}

		return auto;
	}

	function collect(ctx: CollectCtx<TResolvedOptions>): {
		slots: TSlots;
		contributes: Contribution<unknown>[];
	} {
		const userContribs: Contribution<unknown>[] =
			typeof definition.contributes === "function"
				? definition.contributes({
						slots,
						options: ctx.options,
						app: ctx.app,
					})
				: (definition.contributes ?? []);

		return {
			slots,
			contributes: [...userContribs, ...autoContributions(ctx.cwd)].map(
				(c) => ({
					...c,
					plugin: name,
				}),
			),
		};
	}

	const cli: InternalCliPlugin<TOptions, TSlots, TResolvedOptions> = {
		name,
		label: definition.label,
		package: pkg,
		requires,
		callbacks: definition.callbacks ?? {},
		commands: definition.commands ?? {},
		dependencies: definition.dependencies ?? {},
		devDependencies: definition.devDependencies ?? {},
		gitignore: definition.gitignore ?? [],
		schema: definition.schema,
		template,
		scaffold: _scaffold,
		collect,
	};

	const configFactory = (options?: TOptions) => {
		let validated: TResolvedOptions;
		if (definition.schema) {
			const result = definition.schema.safeParse(options ?? {});
			if (!result.success) {
				const summary = result.error.issues
					.map((issue) => {
						const path = issue.path.length ? issue.path.join(".") : "(root)";
						return `${path}: ${issue.message}`;
					})
					.join("; ");
				throw new SlotformError(
					`Invalid options for plugin "${name}": ${summary}`,
					"PLUGIN_CONFIG_INVALID",
				);
			}
			validated = result.data;
		} else {
			validated = (options ?? {}) as unknown as TResolvedOptions;
		}
		return {
			__plugin: name,
			__package: pkg,
			options: validated,
		};
	};

	Object.defineProperty(configFactory, "name", {
		value: name,
		writable: false,
		configurable: true,
	});

	const result = Object.assign(configFactory, {
		package: pkg,
		requires,
		slots,
		cli,
	});

	if (hasCallbacks) {
		Object.assign(result, {
			defineCallbacks: <T>(impl: T): T => impl,
		});
	}

	return result as unknown as PluginFactory<
		TName,
		TOptions,
		TSlots,
		TCallbacks,
		TResolvedOptions
	>;
}

export type { ContributionCtx } from "./slots.ts";
