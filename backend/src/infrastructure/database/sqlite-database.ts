import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dataDirectory = join(process.cwd(), 'backend', 'data');
mkdirSync(dataDirectory, { recursive: true });
export const database = new DatabaseSync(join(dataDirectory, 'exam.db'));
database.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 15000;');
database.exec(readFileSync(join(process.cwd(), 'backend', 'schema.sql'), 'utf8').replace(/^\uFEFF/, ''));
