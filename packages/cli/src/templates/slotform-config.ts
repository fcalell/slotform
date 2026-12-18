export interface ConfigEntry {
	package: string;
	imported: string;
	answers: Record<string, unknown>;
}

export function slotformConfigTemplate(options: {
	name: string;
	domain: string;
	plugins: readonly ConfigEntry[];
}): string {
	const imports = [
		'import { defineConfig } from "@slotform/cli";',
		...options.plugins.map(
			(p) => `import { ${p.imported} } from ${JSON.stringify(p.package)};`,
		),
	];
	const calls = options.plugins.map((p) => {
		const args =
			Object.keys(p.answers).length > 0
				? JSON.stringify(p.answers, null, "\t").replaceAll("\n", "\n\t\t")
				: "";
		return `\t\t${p.imported}(${args}),`;
	});
	return [
		...imports,
		"",
		"export default defineConfig({",
		"\tapp: {",
		`\t\tname: ${JSON.stringify(options.name)},`,
		`\t\tdomain: ${JSON.stringify(options.domain)},`,
		"\t},",
		"\tplugins: [",
		...calls,
		"\t],",
		"});",
		"",
	].join("\n");
}
