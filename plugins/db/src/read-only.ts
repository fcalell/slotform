export const WRITES = ["insert", "update", "delete"] as const;

export function refuse(name: PropertyKey): never {
	throw new Error(
		`A query called db.${String(name)}: a query reads and changes nothing. Define the operation with mutation().`,
	);
}

export function readOnly<T extends object>(
	db: T,
	refused: readonly PropertyKey[],
): T {
	return new Proxy(db, {
		get(target, name) {
			if (refused.includes(name)) return () => refuse(name);
			const value: unknown = Reflect.get(target, name, target);
			return typeof value === "function" ? value.bind(target) : value;
		},
	});
}
