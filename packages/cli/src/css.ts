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
	// biome-ignore lint/suspicious/noControlCharactersInRegex: validating against control chars is the point
	if (/[\u0000-\u001f]/.test(value)) {
		throw new Error(
			`[${label}] cssUrl: URL contains control characters: ${JSON.stringify(value)}`,
		);
	}
	return `url(${cssString(value)})`;
}

const IDENT_RE = /^-?[A-Za-z_][A-Za-z0-9_-]*$/;

export function isCssIdent(value: unknown): value is string {
	return typeof value === "string" && IDENT_RE.test(value);
}

export function cssIdent(value: string, label: string): string {
	if (!isCssIdent(value)) {
		throw new Error(
			`[${label}] invalid CSS identifier: ${JSON.stringify(value)}. ` +
				"Expected an ASCII <ident-token>: optional leading '-', start with a letter or '_', " +
				"followed by letters, digits, '_' or '-'.",
		);
	}
	return value;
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

const VAR_NAME_RE = /^--[A-Za-z_][A-Za-z0-9_-]*(-\*)?$/;

export function cssVarName(value: string, label: string): string {
	if (typeof value !== "string" || !VAR_NAME_RE.test(value)) {
		throw new Error(
			`[${label}] invalid CSS custom-property name: ${JSON.stringify(value)}. ` +
				'Expected a "--"-prefixed <ident>, optionally ending in "-*" ' +
				'(e.g. "--radius-md", "--text-h1--line-height", "--color-*").',
		);
	}
	return value;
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

export function isCssSupportsExpression(value: unknown): value is string {
	if (typeof value !== "string") return false;
	const trimmed = value.trim();
	if (trimmed.length === 0) return false;
	if (/[;{}]/.test(trimmed)) return false;
	return parensBalanced(trimmed);
}

export function cssSupportsExpression(value: string, label: string): string {
	if (!isCssSupportsExpression(value)) {
		throw new Error(
			`[${label}] invalid @supports expression: ${JSON.stringify(value)}. ` +
				"Expected a balanced parenthesized feature query containing no ';' / '{' / '}'.",
		);
	}
	return value.trim();
}
