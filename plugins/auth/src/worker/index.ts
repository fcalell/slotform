import { type AuthRuntimeInput, authRuntimeOn } from "./runtime.ts";
import { sqliteStore } from "./store-sqlite.ts";

export * from "./runtime.ts";

export default function authRuntime<TOptions extends AuthRuntimeInput>(
	options: TOptions,
) {
	return authRuntimeOn(sqliteStore, options);
}
