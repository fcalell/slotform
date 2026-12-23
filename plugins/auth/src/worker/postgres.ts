import { type AuthRuntimeInput, authRuntimeOn } from "./runtime.ts";
import { postgresStore } from "./store-postgres.ts";

export * from "./runtime.ts";

export default function authRuntime<TOptions extends AuthRuntimeInput>(
	options: TOptions,
) {
	return authRuntimeOn(postgresStore, options);
}
