import { makeConfig } from "@lingui/conf";
import { mapMacroOptions, transform } from "@lingui/native-tools";

const MACRO = /from ["']@lingui\/(?:core|react)\/macro["']/;

/** Compiles the Lingui macros of a file for a bundle that Vite does not build. The source messages stay in the code, so the bundle shows them without a catalog. */
export async function compileMacros(
	code: string,
	path: string,
): Promise<string> {
	if (!MACRO.test(code)) return code;
	const config = makeConfig({ locales: [] }, { skipValidation: true });
	return (
		await transform(code, path, {
			macro: { descriptorFields: "all", ...mapMacroOptions(config) },
		})
	).code;
}
