declare module "virtual:slotform-schema" {
	import type { OperationDescriptor } from "@slotform/api/operation";

	export const SCHEMA: Readonly<Record<string, OperationDescriptor>>;
}
