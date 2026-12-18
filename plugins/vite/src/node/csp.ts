import { createHash } from "node:crypto";

const CSP = "content-security-policy";

export function headerKey(name: string): string {
	return name.toLowerCase();
}

interface Directive {
	name: string;
	sources: string[];
}

function parse(policy: string): Directive[] {
	const out: Directive[] = [];
	const seen = new Set<string>();
	for (const segment of policy.split(";")) {
		const [name, ...sources] = segment.trim().split(/\s+/);
		if (!name) continue;
		const id = name.toLowerCase();
		if (seen.has(id)) continue;
		seen.add(id);
		out.push({ name, sources });
	}
	return out;
}

const isNone = (source: string) => source.toLowerCase() === "'none'";

const denies = (sources: string[]) => sources.some(isNone);

function unionSources(a: string[], b: string[]): string[] | undefined {
	if (denies(a) || denies(b))
		return denies(a) && denies(b) ? ["'none'"] : undefined;
	const union: string[] = [];
	for (const source of [...a, ...b]) {
		if (!union.includes(source)) union.push(source);
	}
	return union;
}

export function mergeCsp(a: string, b: string): string | undefined {
	const merged = new Map<string, Directive>();
	for (const directive of [...parse(a), ...parse(b)]) {
		const id = directive.name.toLowerCase();
		const held = merged.get(id);
		if (held === undefined) {
			merged.set(id, directive);
			continue;
		}
		const sources = unionSources(held.sources, directive.sources);
		if (sources === undefined) return undefined;
		merged.set(id, { name: held.name, sources });
	}
	return [...merged.values()]
		.map((d) => [d.name, ...d.sources].join(" "))
		.join("; ");
}

export function scriptHash(script: string): string {
	return `'sha256-${createHash("sha256").update(script, "utf8").digest("base64")}'`;
}

const SCRIPT_ELEMENT = ["script-src-elem", "script-src", "default-src"];

const allowsEveryInline = (sources: string[]) =>
	sources.some((s) => s.toLowerCase() === "'unsafe-inline'") &&
	!sources.some((s) => /^'(?:sha256|sha384|sha512|nonce)-/i.test(s));

export function allowScript(policy: string, source: string): string {
	const directives = parse(policy);
	const deciding = SCRIPT_ELEMENT.map((name) =>
		directives.find((d) => d.name.toLowerCase() === name),
	).find((d) => d !== undefined);
	if (deciding === undefined || allowsEveryInline(deciding.sources))
		return policy;
	const allowed = mergeCsp(policy, `${deciding.name} ${source}`);
	if (allowed === undefined)
		throw new Error(
			`the Content-Security-Policy's ${deciding.name} 'none' refuses the script ${source}`,
		);
	return allowed;
}

export function mergeClientHeader(
	a: string,
	b: string,
	key: string,
): string | undefined {
	return key === CSP ? mergeCsp(a, b) : undefined;
}
