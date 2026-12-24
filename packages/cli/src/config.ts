import type { AnyCliPlugin } from "./lib/create-plugin.ts";

export interface PluginConfig<
	TName extends string = string,
	TOptions = unknown,
	TInput = unknown,
> {
	readonly __plugin: TName;
	readonly __package: string;
	readonly __cli: AnyCliPlugin;
	readonly options: TOptions;
	readonly __input?: TInput;
}

export interface ValidationError {
	plugin: string;
	message: string;
	fix?: string;
	chain?: readonly string[];
}

export interface ValidationResult {
	valid: boolean;
	errors: ValidationError[];
}

export interface AppConfig {
	name: string;
	/** The production origins are `https://<domain>` and `https://app.<domain>`. */
	domain: string;
	/** Replaces the origins derived from `domain`. */
	origins?: string[];
}

export interface SlotformConfig<
	T extends readonly PluginConfig[] = readonly PluginConfig[],
> {
	app: AppConfig;
	plugins: T;
	validate(): ValidationResult;
}

export type ExtractPlugin<
	T extends readonly PluginConfig[],
	N extends string,
> = Extract<T[number], { __plugin: N }>;

export function getPlugin<T extends readonly PluginConfig[], N extends string>(
	config: SlotformConfig<T>,
	name: N,
): ExtractPlugin<T, N> {
	const found = config.plugins.find((p) => p.__plugin === name);
	if (!found) throw new Error(`Plugin "${name}" not found in config`);
	return found as ExtractPlugin<T, N>;
}

export function defineConfig<const T extends readonly PluginConfig[]>(input: {
	app: AppConfig;
	plugins: T;
}): SlotformConfig<T> {
	return {
		app: input.app,
		plugins: input.plugins,
		validate() {
			const errors: ValidationError[] = [];

			if (!input.app || typeof input.app !== "object") {
				errors.push({
					plugin: "app",
					message: "app is required (expected { name, domain })",
				});
			} else {
				if (
					typeof input.app.name !== "string" ||
					input.app.name.trim() === ""
				) {
					errors.push({ plugin: "app", message: "app.name is required" });
				}
				if (
					typeof input.app.domain !== "string" ||
					input.app.domain.trim() === ""
				) {
					errors.push({ plugin: "app", message: "app.domain is required" });
				}
			}

			const seen = new Set<string>();
			for (const plugin of input.plugins) {
				if (typeof plugin?.__plugin !== "string" || plugin.__plugin === "") {
					errors.push({
						plugin: "(unknown)",
						message:
							"Plugin entry is missing __plugin. Use the factory returned by plugin() instead of constructing config objects by hand.",
					});
					continue;
				}
				if (typeof plugin.__package !== "string" || plugin.__package === "") {
					errors.push({
						plugin: plugin.__plugin,
						message: `Plugin "${plugin.__plugin}" is missing __package. Call its factory (e.g. ${plugin.__plugin}()) — plugin() stamps __package automatically; hand-authored entries must set it explicitly.`,
					});
				}
				if (typeof plugin.__cli !== "object" || plugin.__cli === null) {
					errors.push({
						plugin: plugin.__plugin,
						message: `Plugin "${plugin.__plugin}" carries no plugin definition.`,
						fix: `Call its factory, ${plugin.__plugin}(), instead of writing the entry by hand.`,
					});
				}
				if (seen.has(plugin.__plugin)) {
					errors.push({
						plugin: plugin.__plugin,
						message: `Duplicate plugin: "${plugin.__plugin}" appears more than once.`,
					});
				}
				seen.add(plugin.__plugin);
			}

			return { valid: errors.length === 0, errors };
		},
	};
}
