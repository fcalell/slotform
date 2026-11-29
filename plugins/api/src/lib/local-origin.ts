const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]", "0.0.0.0"]);

export function isLocalOrigin(origin: string): boolean {
	try {
		const { hostname } = new URL(origin);
		return (
			LOCAL_HOSTNAMES.has(hostname) ||
			hostname.endsWith(".localhost") ||
			hostname.endsWith(".localdomain")
		);
	} catch {
		return false;
	}
}
