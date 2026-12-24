import { localDateTime, newId, type Row } from '../../infrastructure/repositories/sqlite-query.repository.js';
import { caThiCauTrucRepository } from '../../infrastructure/repositories/ca-thi-va-cau-truc.repository.js';
import { AppError } from '../app-error.js';

const dateValue = (value: string) => localDateTime(new Date(value));

export function createExam(data: Row, actor: string) {
  const structureId = String(data.maCauTruc ?? '').trim();
  if (!structureId) throw new AppError('Vui lòng chọn cấu trúc bài thi');

  const structure = caThiCauTrucRepository.structure(structureId);
  if (!structure) throw new AppError('Không tìm thấy cấu trúc đề thi');

  const allocations = caThiCauTrucRepository.allocations(structureId);
  if (allocations.reduce((sum: number, a: Row) => sum + a.soCau, 0) !== structure.tongSoCau) {
    throw new AppError('Tổng phân bổ không khớp cấu trúc');
  }

  const selected: string[] = [];
  for (const row of allocations) {
    const found = caThiCauTrucRepository.randomQuestions(structure.maMon, row.chuong, row.mucDo, row.soCau);
    if (found.length < row.soCau) {
      throw new AppError(`Ngân hàng thiếu câu hỏi: ${row.chuong} / ${row.mucDo} (cần ${row.soCau}, có ${found.length})`);
    }
    selected.push(...found.map((q: Row) => q.maCauHoi));
  }

  const examId = newId('DE');
  const scale = Number(data.thangDiem) || 10;
  const name = String(data.tenKyThi ?? '').trim();
  const hasCallInfo = Boolean(name || data.thoiGianMo || data.thoiGianKetThuc);

  if (hasCallInfo) {
    if (!name || !data.thoiGianMo || !data.thoiGianKetThuc || new Date(data.thoiGianKetThuc) <= new Date(data.thoiGianMo)) {
      throw new AppError('Thông tin kỳ thi hoặc khung giờ chưa hợp lệ');
    }
    const callId = newId('CA');
    caThiCauTrucRepository.createExam(examId, structureId, selected, actor, scale, {
      callId,
      name,
      opens: dateValue(data.thoiGianMo),
      closes: dateValue(data.thoiGianKetThuc),
      attempts: Number(data.soLuotLamToiDa) || 1,
    });
    return { maDe: examId, maCaThi: callId, trangThai: 'Chờ mở' };
  }

  caThiCauTrucRepository.createExam(examId, structureId, selected, actor, scale);
  return { maDe: examId, trangThai: 'Chờ mở' };
}
