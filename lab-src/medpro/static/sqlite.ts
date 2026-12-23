/**
 * A stand-in for Node's `node:sqlite` DatabaseSync, backed by sql.js (SQLite compiled
 * to WebAssembly). It covers exactly what lib/server/db.ts uses: exec, and prepare()
 * with all / get / run. sql.js loads asynchronously, so static/main.tsx calls
 * `loadSqlite()` before the shop renders and anything opens the database.
 */
import initSqlJs, { type Database, type SqlJsStatic, type SqlValue } from "sql.js";
import wasmUrl from "sql.js/dist/sql-wasm.wasm?url";

export type SQLValue = null | number | bigint | string | Uint8Array;
type Row = Record<string, SQLValue>;

let SQL: SqlJsStatic | null = null;

export async function loadSqlite() {
  SQL ??= await initSqlJs({ locateFile: () => wasmUrl });
}

const bindable = (params: SQLValue[]): SqlValue[] =>
  params.map((v) => (v === undefined ? null : typeof v === "bigint" ? Number(v) : v)) as SqlValue[];

class StatementSync {
  constructor(private db: Database, private sql: string) {}

  all(...params: SQLValue[]): Row[] {
    const stmt = this.db.prepare(this.sql);
    try {
      stmt.bind(bindable(params));
      const rows: Row[] = [];
      while (stmt.step()) rows.push(stmt.getAsObject() as Row);
      return rows;
    } finally {
      stmt.free();
    }
  }

  get(...params: SQLValue[]): Row | undefined {
    return this.all(...params)[0];
  }

  run(...params: SQLValue[]) {
    this.db.run(this.sql, bindable(params));
    const changes = this.db.getRowsModified();
    const last = this.db.exec("SELECT last_insert_rowid()")[0]?.values[0]?.[0] ?? 0;
    return { changes, lastInsertRowid: Number(last) };
  }
}

export class DatabaseSync {
  private db: Database;
  constructor(_path?: string) {
    if (!SQL) throw new Error("sql.js is not loaded yet: call loadSqlite() first.");
    this.db = new SQL.Database();
  }
  exec(sql: string) {
    this.db.exec(sql);
  }
  prepare(sql: string) {
    return new StatementSync(this.db, sql);
  }
}
