import type { LucideIconData } from "lucide-react";
import { dynamicIconImports as files } from "lucide-react/dynamic.mjs";

type LoadGlyph = () => Promise<{ __iconData: LucideIconData }>;

const pascal = (file: string) =>
	file.replace(/(?:^|-)(\w)/g, (_, first: string) => first.toUpperCase());

export const FILES: ReadonlyMap<string, LoadGlyph> = new Map(
	Object.entries<LoadGlyph>(files).map(([file, load]) => [pascal(file), load]),
);
