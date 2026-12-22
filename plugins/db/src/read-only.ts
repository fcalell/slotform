const WRITES = new Set<PropertyKey>([
	"insert",
	"update",
	"delete",
	"run",
	"transaction",
]);

export function readOnly<T extends object>(db: T): T {
	return new Proxy(db, {
		get(target, name) {
			if (WRITES.has(name))
				return () => {
					throw new Error(
						`A query called db.${String(name)}: a query reads and changes nothing. Define the operation with mutation().`,
					);
				};
			const value: unknown = Reflect.get(target, name, target);
			return typeof value === "function" ? value.bind(target) : value;
		},
	});
}
