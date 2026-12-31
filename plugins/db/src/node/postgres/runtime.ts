import type { TsExpression } from "@slotform/cli/ast";
import type { PostgresSettings } from "../../types.ts";

export function postgresRuntime(settings: PostgresSettings) {
	const urlVar: TsExpression = { kind: "string", value: settings.urlVar };
	const bounds = Object.entries(settings.pool).filter(
		(bound): bound is [string, number] => bound[1] !== undefined,
	);
	return {
		source: "@slotform/db/runtime/postgres",
		service: "postgresClients",
		boot: "requirePostgresSchema",
		bootName: "db-schema",
		envVar: [{ key: "urlVar", value: urlVar }],
		env: { name: settings.urlVar, devDefault: "" },
		options: {
			urlVar,
			...(bounds.length === 0
				? {}
				: {
						pool: {
							kind: "object" as const,
							properties: bounds.map(([key, value]) => ({
								key,
								value: { kind: "number" as const, value },
							})),
						},
					}),
		},
	};
}
