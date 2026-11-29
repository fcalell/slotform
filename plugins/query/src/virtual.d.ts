declare module "virtual:slotform-schema" {
	import type { ProcedureSchema } from "@slotform/ui-core/form";

	export const SCHEMA: Readonly<Record<string, ProcedureSchema>>;
}
