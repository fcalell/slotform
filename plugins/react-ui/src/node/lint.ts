import { posix } from "node:path";
import type { LintPlugin } from "@slotform/cli/specs";
import { APP_SOURCE_DIR } from "./codegen.ts";

const LINT_RULES = [
	"no-class-on-component",
	"no-host-look",
	"no-arbitrary-value",
	"no-raw-style",
	"no-img",
	"no-density",
	"no-navigate-act",
] as const;

export function lintPlugins(routesDir: string | null): LintPlugin[] {
	const appDir = routesDir === null ? APP_SOURCE_DIR : posix.dirname(routesDir);
	const includes = [appDir === "." ? "**" : `${appDir}/**`];
	return LINT_RULES.map((rule) => ({
		path: `@slotform/react-ui/lint/${rule}.grit`,
		includes,
	}));
}
