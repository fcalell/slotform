import { writeFileSync } from "node:fs";
import { deriveTheme } from "../src/derive.ts";
import { designMd } from "../src/design-md.ts";

writeFileSync(
	new URL("../DESIGN.md", import.meta.url),
	designMd(deriveTheme()),
);
