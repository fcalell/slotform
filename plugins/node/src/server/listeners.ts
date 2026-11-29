import { isIP } from "node:net";
import { LISTENER_ENV, ORIGIN_ENV } from "@slotform/api/wire";

const HOST_SHAPE = /^[a-z0-9.\-[\]:]+$/i;

const LOCAL_NAMES = new Set(["localhost", "[::1]"]);

export function hostOf(header: string, protocol: string): string | null {
	if (!HOST_SHAPE.test(header)) return null;
	try {
		const url = new URL(`${protocol}//${header}`);
		return url.pathname === "/" && url.username === "" ? url.host : null;
	} catch {
		return null;
	}
}

export function originOf(value: unknown): string | null {
	if (typeof value !== "string" || value === "") return null;
	try {
		const url = new URL(value);
		if (url.protocol !== "http:" && url.protocol !== "https:") return null;
		return url.origin;
	} catch {
		return null;
	}
}

export function boundHost(
	host: string | undefined,
	port: number,
): string | null {
	if (host === undefined) return null;
	const name = host.includes(":") ? `[${host}]` : host;
	return hostOf(`${name}:${port}`, "http:");
}

export function isDev(env: Record<string, string | undefined>): boolean {
	return env.SLOTFORM_DEV === "1";
}

export function mainAdmits(input: {
	host: string | undefined;
	origins: readonly string[] | undefined;
	bound: string | null;
	dev: boolean;
}): boolean {
	const { host, origins, bound, dev } = input;
	if (origins === undefined || origins.includes("*")) return true;
	if (host === undefined) return false;
	for (const origin of origins) {
		let url: URL;
		try {
			url = new URL(origin);
		} catch {
			continue;
		}
		if (hostOf(host, url.protocol) === url.host) return true;
	}
	const literal = hostOf(host, "http:");
	if (literal === null) return false;
	if (bound !== null && literal === bound) return true;
	if (!dev) return false;
	const name = new URL(`http://${literal}`).hostname;
	return (
		LOCAL_NAMES.has(name) ||
		name.endsWith(".localhost") ||
		isIP(name.replace(/^\[|\]$/g, "")) !== 0
	);
}

export function listenerAdmits(
	host: string | undefined,
	origin: string | null,
): boolean {
	if (host === undefined || origin === null) return false;
	const url = new URL(origin);
	return hostOf(host, url.protocol) === url.host;
}

export function listenerEnv(
	base: Record<string, string | undefined>,
	name: string,
	origin: string,
): Record<string, string | undefined> {
	const own: Record<string, string> = {
		[LISTENER_ENV]: name,
		[ORIGIN_ENV]: origin,
	};
	return new Proxy(base, {
		get: (target, key) =>
			typeof key === "string" && Object.hasOwn(own, key)
				? own[key]
				: Reflect.get(target, key),
		has: (target, key) =>
			(typeof key === "string" && Object.hasOwn(own, key)) ||
			Reflect.has(target, key),
		ownKeys: (target) => [
			...new Set([...Reflect.ownKeys(target), ...Object.keys(own)]),
		],
		getOwnPropertyDescriptor: (target, key) =>
			typeof key === "string" && Object.hasOwn(own, key)
				? {
						value: own[key],
						enumerable: true,
						configurable: true,
						writable: false,
					}
				: Reflect.getOwnPropertyDescriptor(target, key),
	});
}
