import type { Route } from "./roster/descriptors.ts";

interface Parts {
	path: string;
	params: Array<[string, string]>;
	hash: string;
}

function decode(text: string): string {
	try {
		return decodeURIComponent(text.replaceAll("+", " "));
	} catch {
		return text;
	}
}

function parts(route: string): Parts {
	const [beforeHash = "", ...afterHash] = route.split("#");
	const hash = afterHash.join("#");
	const [written = "", ...afterPath] = beforeHash.split("?");
	const path = written.replace(/(.)\/+$/, "$1");
	const params = afterPath
		.join("?")
		.split("&")
		.filter((pair) => pair !== "")
		.map((pair): [string, string] => {
			const at = pair.indexOf("=");
			return at < 0
				? [decode(pair), ""]
				: [decode(pair.slice(0, at)), decode(pair.slice(at + 1))];
		});
	return { path, params, hash };
}

function narrows(want: Parts, here: Parts): boolean {
	if (want.hash !== "" && here.hash !== want.hash) return false;
	return want.params.every(([key, value]) =>
		here.params.some(([k, v]) => k === key && v === value),
	);
}

function below(want: string, here: string): boolean {
	return here === want || here.startsWith(`${want}/`);
}

export function isCurrent(route: string, at: string): boolean {
	const want = parts(route);
	const here = parts(at);
	if (route.startsWith("#")) return here.hash === want.hash;
	if (!narrows(want, here)) return false;
	if (want.path === "/") return here.path === "/";
	return below(want.path, here.path);
}

export function placeAt<Route extends string>(
	places: readonly { route: Route }[],
	at: string,
): Route | undefined {
	const here = parts(at);
	let owner: { route: Route; path: number; params: number } | undefined;
	for (const { route } of places) {
		const want = parts(route);
		if (route.startsWith("#") || !narrows(want, here)) continue;
		if (want.path !== "/" && !below(want.path, here.path)) continue;
		const path = want.path.length;
		const params = want.params.length;
		if (
			owner === undefined ||
			path > owner.path ||
			(path === owner.path && params > owner.params)
		)
			owner = { route, path, params };
	}
	return owner?.route;
}

export interface PlaceNode<Route extends string = string> {
	route: Route;
	children?: readonly PlaceNode<Route>[];
}

export function flatPlaces<P extends PlaceNode<string>>(
	places: readonly P[],
): P[] {
	const out: P[] = [];
	const walk = (level: readonly PlaceNode<string>[]) => {
		for (const place of level) {
			out.push(place as P);
			if (place.children) walk(place.children);
		}
	};
	walk(places);
	return out;
}

export interface TrailPart {
	label: string;
	route?: Route;
}

export function placeTrail<P extends PlaceNode<string>>(
	places: readonly P[],
	at: string,
): P[] {
	const owner = placeAt(flatPlaces(places), at);
	if (owner === undefined) return [];
	const down = (level: readonly PlaceNode<string>[]): P[] | undefined => {
		for (const place of level) {
			const one = place as P;
			if (place.route === owner) return [one];
			const below = place.children ? down(place.children) : undefined;
			if (below) return [one, ...below];
		}
		return undefined;
	};
	return down(places) ?? [];
}

export function trailEnds<P>(trail: readonly P[]): {
	above: readonly P[];
	here: P | undefined;
} {
	return { above: trail.slice(0, -1), here: trail.at(-1) };
}

export function placesFolded(
	places: readonly PlaceNode<string>[],
	chosen: Readonly<Record<string, boolean>>,
	trail: readonly PlaceNode<string>[],
): string[] {
	const path = new Set(trail.map((place) => place.route));
	return flatPlaces(places)
		.filter((place) => (place.children?.length ?? 0) > 0)
		.filter((place) => !(chosen[place.route] ?? path.has(place.route)))
		.map((place) => place.route);
}
