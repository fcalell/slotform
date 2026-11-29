import type { AppRouter } from "../../../.slotform/worker";

type Region = AppRouter["settings"]["general"]["__output"]["region"];

export const REGION_LABELS = {
	fra: "Frankfurt, eu-central-1",
	iad: "Washington, us-east-1",
	sin: "Singapore, ap-southeast-1",
} as const satisfies Record<Region, string>;

export const REGIONS = Object.entries(REGION_LABELS).map(([value, label]) => ({
	value: value as Region,
	label,
}));
