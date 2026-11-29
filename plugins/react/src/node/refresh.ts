import { allowScript, scriptHash } from "@slotform/vite/csp";
import type { Plugin } from "vite";

export function refreshPolicyPlugin(preambleCode: string): Plugin {
	return {
		name: "slotform:refresh-policy",
		apply: "serve",
		config(config) {
			const headers = config.server?.headers ?? {};
			const name = Object.keys(headers).find(
				(key) => key.toLowerCase() === "content-security-policy",
			);
			const policy = name === undefined ? undefined : headers[name];
			if (name === undefined || typeof policy !== "string") return;
			const preamble = preambleCode.replace("__BASE__", config.base ?? "/");
			return {
				server: {
					headers: { [name]: allowScript(policy, scriptHash(preamble)) },
				},
			};
		},
	};
}
