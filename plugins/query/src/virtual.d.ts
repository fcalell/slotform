declare module "virtual:slotform-schema" {
	import type { ClientDescriptor } from "@slotform/api/operation";

	export const SCHEMA: Readonly<Record<string, ClientDescriptor>>;
}
