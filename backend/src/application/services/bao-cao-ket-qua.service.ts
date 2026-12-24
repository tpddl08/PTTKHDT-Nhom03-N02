import { reportRepository } from '../../infrastructure/repositories/bao-cao.repository.js';
import { newId, type Row } from '../../infrastructure/repositories/sqlite-query.repository.js';
import { calls } from './ca-thi-va-cau-truc.service.js';

export function report(callId = '', from = '', to = '') {
  const rows = reportRepository.rows(callId, from, to);
  const scores = rows.map((r: Row) => Number(r.diem));
  return {
    rows,
    stats: {
      tongBai: rows.length,
      diemTrungBinh: scores.length ? Math.round((scores.reduce((a: number, b: number) => a + b, 0) / scores.length) * 100) / 100 : 0,
      caoNhat: Math.max(0, ...scores),
    },
  };
}

export function saveExportedReport(from: string, to: string, actor: string, attemptIds: string[]) {
  const id = newId('BC');
  const range = `${from || 'Tất cả'} - ${to || 'Hiện tại'}`;
  reportRepository.saveReport(id, range, actor, attemptIds);
  return id;
}

export function dashboard() {
  return { ...reportRepository.dashboard(), recentCalls: calls().slice(0, 5) };
}
