export const APP_SOURCE_DIR = "src";

export function appCss(accent: number | undefined): string {
	const lines = [
		'@import "tailwindcss" source(none);',
		'@import "@slotform/react-ui/globals.css";',
		`@source "../${APP_SOURCE_DIR}";`,
	];
	if (accent !== undefined)
		lines.push(`@layer base { :root { --accent: ${accent}; } }`);
	return `${lines.join("\n")}\n`;
}
