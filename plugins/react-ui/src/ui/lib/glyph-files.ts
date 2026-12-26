import { dynamicIconImports as files } from "lucide-react/dynamic.mjs";

type File = keyof typeof files;

const pascal = (file: string) =>
	file.replace(/(?:^|-)(\w)/g, (_, first: string) => first.toUpperCase());

export const FILES: ReadonlyMap<string, File> = new Map(
	(Object.keys(files) as File[]).map((file) => [pascal(file), file]),
);
