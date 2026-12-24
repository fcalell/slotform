import { readFileSync } from "node:fs";

const { name } = JSON.parse(
	readFileSync(new URL("../package.json", import.meta.url), "utf8"),
) as { name: string };

export const uiCoreGuide = [
	{
		page: "accessibility",
		trigger: "Writing or reviewing a component or a screen",
	},
	{
		page: "behavior",
		trigger: "Writing an act, a sheet, a form or a region that draws a read",
	},
].map((p) => ({ domain: "ui-core", package: name, ...p }));
