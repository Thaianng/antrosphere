import type { DatabaseSync, SQLInputValue } from 'node:sqlite'
import type { Env } from '../worker/index.ts'

/** Run the Worker's D1 statements against real SQLite in local API and browser checks. */
export function sqliteBinding(db: DatabaseSync): Env['DB'] {
  const statement = (sql: string, args: SQLInputValue[]) => ({
    bind: (...values: SQLInputValue[]) => statement(sql, values),
    async first<T>(): Promise<T | null> { return (db.prepare(sql).get(...args) ?? null) as T | null },
    async all<T>(): Promise<{ results: T[] }> { return { results: db.prepare(sql).all(...args) as T[] } },
    async run(): Promise<{ results: never[] }> { db.prepare(sql).run(...args); return { results: [] } },
  })
  return { prepare: sql => statement(sql, []), batch: statements => Promise.all(statements.map(statement => statement.all<never>())) }
}
