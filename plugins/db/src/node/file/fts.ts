import { existsSync } from "node:fs";
import {
	FTS_REGISTRY,
	type FtsDefinition,
	ftsShadowTables,
} from "../../fts.ts";
import { SqliteConnection } from "../../sqlite/connection.ts";
import {
	assertUnique,
	type FtsState,
	ftsIntegrityChecks,
	ftsState,
	holdsRegistry,
	MASTER_SQL,
	type MasterRow,
	REGISTERED_SQL,
	refuseCollisions,
	TRIGGERS_SQL,
	verifyFtsTriggers,
} from "../sqlite/fts.ts";

function readFtsState(
	db: SqliteConnection,
	declared: FtsDefinition[],
): FtsState {
	const rows = db.prepare<MasterRow>(MASTER_SQL).all();
	return ftsState(
		rows,
		holdsRegistry(rows)
			? db.prepare<{ name: string; hash: string }>(REGISTERED_SQL).all()
			: [],
		declared,
	);
}

export function ftsKeepOut(file: string, declared: FtsDefinition[]): string[] {
	assertUnique(declared);
	if (!existsSync(file))
		return [
			FTS_REGISTRY,
			...declared.flatMap((d) => [d.name, ...ftsShadowTables(d.name)]),
		];
	const db = new SqliteConnection(file, { readOnly: true });
	try {
		const state = readFtsState(db, declared);
		refuseCollisions(file, state.collisions);
		return state.keepOut;
	} finally {
		db.close();
	}
}

function verifyFts(db: SqliteConnection, declared: FtsDefinition[]): void {
	verifyFtsTriggers(
		db.prepare<{ name: string; sql: string }>(TRIGGERS_SQL).all(),
		declared,
	);
	for (const check of ftsIntegrityChecks(declared)) db.prepare(check).run();
}

export function applyFtsLocal(file: string, declared: FtsDefinition[]): void {
	assertUnique(declared);
	const db = new SqliteConnection(file);
	try {
		db.transaction(() => {
			const state = readFtsState(db, declared);
			refuseCollisions(file, state.collisions);
			for (const statement of state.statements) db.exec(statement);
			verifyFts(db, declared);
		}).immediate();
	} finally {
		db.close();
	}
}
