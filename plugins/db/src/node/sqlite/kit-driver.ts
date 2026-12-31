import { registerHooks } from "node:module";
import { SqliteConnection, type Statement } from "../../sqlite/connection.ts";

registerHooks({
	resolve: (specifier, context, next) =>
		specifier === "better-sqlite3"
			? { url: import.meta.url, format: "module", shortCircuit: true }
			: next(specifier, context),
});

export default class KitDriver extends SqliteConnection {
	override prepare<T>(sql: string): Statement<T> & { bind(): Statement<T> } {
		const statement = super.prepare<T>(sql);
		return { ...statement, bind: () => statement };
	}
}
