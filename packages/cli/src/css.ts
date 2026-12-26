const STRING_ESCAPE_RE = /[\\"\n\r\f]/g;
const STRING_ESCAPE_MAP: Record<string, string> = {
	"\\": "\\\\",
	'"': '\\"',
	"\n": "\\A ",
	"\r": "\\D ",
	"\f": "\\C ",
};

export function cssString(value: string): string {
	const escaped = value.replace(
		STRING_ESCAPE_RE,
		(c) => STRING_ESCAPE_MAP[c] ?? c,
	);
	return `"${escaped}"`;
}

export function cssUrl(value: string, label: string): string {
	if (typeof value !== "string" || value.length === 0) {
		throw new Error(`[${label}] cssUrl: empty URL`);
	}
	if (/[\u0000-\u001f]/.test(value)) {
		throw new Error(
			`[${label}] cssUrl: URL contains control characters: ${JSON.stringify(value)}`,
		);
	}
	return `url(${cssString(value)})`;
}

function parensBalanced(value: string): boolean {
	let depth = 0;
	for (const ch of value) {
		if (ch === "(") depth++;
		else if (ch === ")") {
			depth--;
			if (depth < 0) return false;
		}
	}
	return depth === 0;
}

const TOKEN_VALUE_ILLEGAL_RE = /[;{}\\\n\r\f]|\/\*|\*\//;

export function cssTokenValue(value: string, label: string): string {
	if (typeof value !== "string" || value.trim().length === 0) {
		throw new Error(`[${label}] cssTokenValue: empty value`);
	}
	if (TOKEN_VALUE_ILLEGAL_RE.test(value)) {
		throw new Error(
			`[${label}] cssTokenValue: value contains illegal characters: ${JSON.stringify(value)}`,
		);
	}
	if (!parensBalanced(value)) {
		throw new Error(
			`[${label}] cssTokenValue: value has unbalanced parentheses: ${JSON.stringify(value)}`,
		);
	}
	return value.trim();
}
