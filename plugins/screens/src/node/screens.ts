export const SCREEN_STATES = [
	{ state: "data", exportName: "Data", name: "Data" },
	{ state: "loading", exportName: "Loading", name: "Loading" },
	{ state: "error", exportName: "Error", name: "Error" },
	{ state: "empty", exportName: "Empty", name: "Empty" },
	{ state: "notFound", exportName: "NotFound", name: "Not found" },
] as const;

export const globalTag = (name: string, value: string): string =>
	`${name}:${value}`;
export const stateTag = (state: string): string => `state:${state}`;

export const isPathless = (segment: string): boolean =>
	/^(_|\(.*\)$)/.test(segment);

export function screenTitle(routeId: string): string {
	const path = routeId
		.replace(/^\//, "")
		.split("/")
		.filter((segment) => !isPathless(segment))
		.join("/");
	if (path === "") return "Screens/index";
	return `Screens/${path.endsWith("/") ? `${path}index` : path}`;
}
