const PARAM = /\{(-?)\$(\w*)\}|\$(\w*)/g;

type Given = Readonly<
	Record<string, string | Readonly<Record<string, string>>>
>;

function scopesOf(routeId: string, params: Given): string[] {
	return Object.keys(params)
		.filter(
			(key) =>
				key.startsWith("/") &&
				(routeId === key ||
					routeId.startsWith(key.endsWith("/") ? key : `${key}/`)),
		)
		.sort((a, b) => a.length - b.length);
}

export function paramsFor(
	routeId: string,
	params: Given,
): Record<string, string> {
	const out: Record<string, string> = {};
	for (const [name, value] of Object.entries(params))
		if (typeof value === "string") out[name] = value;
	for (const scope of scopesOf(routeId, params)) {
		const values = params[scope];
		if (typeof values === "object") Object.assign(out, values);
	}
	return out;
}

export function routeUrl(
	routeId: string,
	fullPath: string,
	given: Given,
): string {
	const params = paramsFor(routeId, given);
	const url = fullPath.replace(
		PARAM,
		(_match, optional: string | undefined, braced: string, bare: string) => {
			const name = (braced ?? bare) || "_splat";
			const value = params[name];
			if (value !== undefined) return value;
			if (optional) return "";
			const searched = [
				"the plain params",
				...scopesOf(routeId, given).map((scope) => `the entry ${scope}`),
			].join(", ");
			throw new Error(
				`no example value for the param "${name}" of the route ${routeId} (searched ${searched}): add { ${name}: "…" } to the params in src/app/fixtures.ts, or under the key "${routeId}"`,
			);
		},
	);
	return url.replace(/\/{2,}/g, "/") || "/";
}

export function withSearch(url: string, search = ""): string {
	const bare = search.replace(/^\?/, "");
	return bare === "" ? url : `${url}?${bare}`;
}
