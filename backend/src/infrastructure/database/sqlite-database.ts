import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dataDirectory = join(process.cwd(), 'backend', 'data');
mkdirSync(dataDirectory, { recursive: true });
export const database = new DatabaseSync(join(dataDirectory, 'exam.db'));
database.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 15000;');
database.exec(readFileSync(join(process.cwd(), 'backend', 'schema.sql'), 'utf8').replace(/^\uFEFF/, ''));

const deThiCols = (database.prepare('PRAGMA table_info(DeThi)').all() as Array<{ name: string }>).map(c => c.name);
if (!deThiCols.includes('trangThai')) {
  database.exec("ALTER TABLE DeThi ADD COLUMN trangThai TEXT NOT NULL DEFAULT 'Chờ mở'");
}
if (!deThiCols.includes('maNguoiTao')) {
  database.exec("ALTER TABLE DeThi ADD COLUMN maNguoiTao TEXT REFERENCES NguoiDung(maNguoiDung) ON DELETE RESTRICT");
  database.exec("UPDATE DeThi SET maNguoiTao = 'gv001' WHERE maNguoiTao IS NULL");
}
