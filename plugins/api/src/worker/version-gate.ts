import type { MiddlewareHandler } from "hono";
import { CLIENT_BUILD_HEADER, CLIENT_PLATFORM_HEADER } from "../wire.ts";

const BUILD_NUMBER_RE = /^\d+$/;

/** The lowest native build each platform's client may call the RPC endpoint with. */
export interface NativeBuildFloor {
	ios: number;
	android: number;
}

function within(pathname: string, prefix: string): boolean {
	return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** Answers `426 UPGRADE_REQUIRED` to a native build below its platform's floor on the RPC endpoint at `prefix`. A build that names its platform but no readable build number is refused too: it is no build the server knows to support. A request that names no platform (a browser, a script) passes, and every other path (auth, raw routes) stays reachable so a stranded client can still sign in and reach its update. */
export function versionGate(
	options: NativeBuildFloor & { prefix: string },
): MiddlewareHandler {
	return async (c, next) => {
		if (!within(c.req.path, options.prefix)) return next();
		const build = c.req.header(CLIENT_BUILD_HEADER);
		const platform = c.req.header(CLIENT_PLATFORM_HEADER);
		const floor =
			platform === "ios"
				? options.ios
				: platform === "android"
					? options.android
					: null;
		if (floor === null) return next();
		if (build && BUILD_NUMBER_RE.test(build) && Number(build) >= floor)
			return next();
		return c.json(
			{
				code: "UPGRADE_REQUIRED",
				message: "A newer version of the app is required.",
			},
			426,
		);
	};
}
