import type { MiddlewareHandler } from "hono";
import {
	CLIENT_BUILD_HEADER,
	CLIENT_PLATFORM_HEADER,
	VERSION_GATE_METRICS_BINDING,
} from "../version-gate-shared.ts";

const BUILD_NUMBER_RE = /^\d+$/;

const AUTH_PREFIX = "/api/auth";

function isWithin(pathname: string, prefix: string): boolean {
	return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function isGatedPath(pathname: string, prefixes: string[]): boolean {
	if (isWithin(pathname, AUTH_PREFIX)) return false;
	return prefixes.some((prefix) => isWithin(pathname, prefix));
}

interface VersionGateOptions {
	ios: number;
	android: number;
	prefixes: string[];
}

interface MetricsDataset {
	writeDataPoint(point: {
		blobs?: string[];
		doubles?: number[];
		indexes?: string[];
	}): void;
}

function isMetricsDataset(value: unknown): value is MetricsDataset {
	return (
		typeof value === "object" &&
		value !== null &&
		"writeDataPoint" in value &&
		typeof value.writeDataPoint === "function"
	);
}

function writeMetric(
	env: unknown,
	event: "walled" | "headerless",
	platform: string | undefined,
	build: string | undefined,
): void {
	if (typeof env !== "object" || env === null) return;
	if (!(VERSION_GATE_METRICS_BINDING in env)) return;
	const dataset = env[VERSION_GATE_METRICS_BINDING];
	if (!isMetricsDataset(dataset)) return;
	try {
		dataset.writeDataPoint({
			blobs: [event, platform ?? "", build ?? ""],
			indexes: [event],
		});
	} catch {}
}

export function versionGate(options: VersionGateOptions): MiddlewareHandler {
	return async (c, next) => {
		if (!isGatedPath(c.req.path, options.prefixes)) return next();

		const build = c.req.header(CLIENT_BUILD_HEADER);
		const platform = c.req.header(CLIENT_PLATFORM_HEADER);
		if (!build || !platform || !BUILD_NUMBER_RE.test(build)) {
			writeMetric(c.env, "headerless", platform, build);
			return next();
		}

		const floor =
			platform === "ios"
				? options.ios
				: platform === "android"
					? options.android
					: null;
		if (floor === null) {
			writeMetric(c.env, "headerless", platform, build);
			return next();
		}

		if (Number(build) < floor) {
			writeMetric(c.env, "walled", platform, build);
			return c.json(
				{
					code: "UPGRADE_REQUIRED",
					message: "A newer version of the app is required.",
				},
				426,
			);
		}

		return next();
	};
}
