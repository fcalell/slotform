export const APP_SOURCE_DIR = "src";

export const LOOK_CSS = [
	'@import "tailwindcss" source(none);',
	'@import "@slotform/react-ui/globals.css";',
];

export function appCss(accent: number | undefined): string {
	const lines = [...LOOK_CSS, `@source "../${APP_SOURCE_DIR}";`];
	if (accent !== undefined)
		lines.push(`@layer base { :root { --accent: ${accent}; } }`);
	return `${lines.join("\n")}\n`;
}
