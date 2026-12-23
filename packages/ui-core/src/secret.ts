import { isPlain } from "./plain.ts";

let held = new WeakMap<Secret, string>();

/** A credential the viewer typed, as everything but the transport holds it: an opaque reference, new for each edit, whose text only the write that sends it reads, once. It prints and serializes as its id alone. */
export class Secret {
	readonly id: string = crypto.randomUUID();
	toJSON(): { secret: string } {
		return { secret: this.id };
	}
}

/** Thrown where a secret was already sent, cancelled or dropped with its caller: it is typed again. */
export class SecretSpent extends Error {
	constructor() {
		super("The secret is no longer held. Type it again.");
		this.name = "SecretSpent";
	}
}

/** Holds what a secret field was typed, as a reference to it; `was`, the reference it replaces, is dropped. None for an empty field. */
export function holdSecret(text: string, was?: Secret): Secret | undefined {
	if (was) held.delete(was);
	if (text === "") return undefined;
	const secret = new Secret();
	held.set(secret, text);
	return secret;
}

/** What the secret holds, for the control it was typed in: none once it is spent. */
export function typedSecret(secret: Secret): string | undefined {
	return held.get(secret);
}

export function dropSecret(secret: Secret): void {
	held.delete(secret);
}

/** Drops every secret held: the caller that typed them is gone. */
export function dropSecrets(): void {
	held = new WeakMap();
}

/** The input as the transport sends it, every secret in it replaced by its text and spent. */
export function revealSecrets(input: unknown): unknown {
	if (input instanceof Secret) {
		const text = held.get(input);
		if (text === undefined) throw new SecretSpent();
		held.delete(input);
		return text;
	}
	if (Array.isArray(input)) return input.map(revealSecrets);
	if (!isPlain(input)) return input;
	return Object.fromEntries(
		Object.entries(input).map(([key, value]) => [key, revealSecrets(value)]),
	);
}
