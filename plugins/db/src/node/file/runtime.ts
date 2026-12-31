import type { TsExpression } from "@slotform/cli/ast";
import type { SqliteSettings } from "../../types.ts";

export function fileRuntime(settings: SqliteSettings) {
	const fileVar: TsExpression = { kind: "string", value: settings.fileVar };
	return {
		source: "@slotform/db/runtime/sqlite",
		service: "sqliteClients",
		boot: "migrateSqlite",
		bootName: "db-migrate",
		envVar: [{ key: "fileVar", value: fileVar }],
		env: { name: settings.fileVar, devDefault: settings.path },
		options: { fileVar },
	};
}
