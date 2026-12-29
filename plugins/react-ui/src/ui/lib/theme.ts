import {
	type ColorScheme,
	type ColorSchemeValue,
	createColorScheme,
	createLocalStorage,
} from "@ui-sdk/core";
import * as z from "zod/mini";

export const ACCENT = "accent";
export const TURN = 360;
export const hue = z.number().check(z.gte(0), z.lt(TURN));

export function colorScheme(defaultValue?: ColorSchemeValue): ColorScheme {
	return createColorScheme({
		defaultValue,
		storage: createLocalStorage("theme"),
	});
}
