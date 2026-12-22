import { randomBytes, pbkdf2Sync, timingSafeEqual } from 'node:crypto';
import { database } from '../database/sqlite-database.js';

export type Row = Record<string, any>;
export type SqlValue = string | number | bigint | Uint8Array | null;

export function all<T extends Row = Row>(sql: string, ...values: SqlValue[]): T[] {
  return database.prepare(sql).all(...values) as unknown as T[];
}
export function one<T extends Row = Row>(sql: string, ...values: SqlValue[]): T | undefined {
  return database.prepare(sql).get(...values) as unknown as T | undefined;
}
export function run(sql: string, ...values: SqlValue[]) {
  return database.prepare(sql).run(...values);
}
export function transaction<T>(work: () => T): T {
  database.exec('BEGIN IMMEDIATE');
  try { const result = work(); database.exec('COMMIT'); return result; }
  catch (error) { database.exec('ROLLBACK'); throw error; }
}
export function localDateTime(date = new Date()): string { const p=(n:number)=>String(n).padStart(2,'0'); return `${date.getFullYear()}-${p(date.getMonth()+1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}:${p(date.getSeconds())}`; }
export function now(): string { return localDateTime(); }
export function newId(prefix: string): string {
  return prefix + Date.now().toString(36).toUpperCase() + randomBytes(3).toString('hex').toUpperCase();
}
export function passwordHash(password: string): string {
  const salt = randomBytes(16).toString('hex');
  return `pbkdf2$180000$${salt}$${pbkdf2Sync(password, salt, 180000, 32, 'sha256').toString('hex')}`;
}
export function verifyPassword(password: string, stored: string): boolean {
  if (!stored.startsWith('pbkdf2$')) return stored === password;
  const [, rounds, salt, hash] = stored.split('$');
  const expected = Buffer.from(hash, 'hex');
  const actual = pbkdf2Sync(password, salt, Number(rounds), 32, 'sha256');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
