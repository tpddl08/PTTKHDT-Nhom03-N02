import ExcelJS from 'exceljs';
import { newId, type Row } from '../../infrastructure/repositories/sqlite-query.repository.js';
import { caThiCauTrucRepository } from '../../infrastructure/repositories/ca-thi-va-cau-truc.repository.js';
import { AppError } from '../app-error.js';

export const subjects = () => caThiCauTrucRepository.subjects();
export const exams = () => caThiCauTrucRepository.exams();
export const calls = () => caThiCauTrucRepository.calls();
export const structures = () => caThiCauTrucRepository.structures();
export const questions = () => caThiCauTrucRepository.questions();

export function createSubject(data: Row) {
  const id = String(data.maMon ?? '').trim().toUpperCase();
  const name = String(data.tenMon ?? '').trim();
  if (!id || !name) throw new AppError('Vui lòng nhập mã môn và tên môn');
  caThiCauTrucRepository.createSubject(id, name);
  return { maMon: id, tenMon: name };
}

export function updateSubject(id: string, data: Row) {
  const name = String(data.tenMon ?? '').trim();
  if (!name) throw new AppError('Vui lòng nhập tên môn');
  caThiCauTrucRepository.updateSubject(id, name);
  return { maMon: id, tenMon: name };
}

export function deleteSubject(id: string) {
  try {
    caThiCauTrucRepository.deleteSubject(id);
    return { deleted: true };
  } catch {
    throw new AppError('Không thể xóa môn học đang được sử dụng');
  }
}

export function createCall(data: Row, actor: string) {
  const id = String(data.maCaThi ?? '').trim().toUpperCase();
  const name = String(data.tenKyThi ?? '').trim();
  const opens = String(data.thoiGianMo ?? '').trim();
  const closes = String(data.thoiGianKetThuc ?? '').trim();
  const attempts = Number(data.soLuotLamToiDa || 1);
  const status = String(data.trangThai || 'Chờ mở');

  if (!id || !name || !opens || !closes) throw new AppError('Vui lòng nhập đầy đủ mã ca thi, tên kỳ thi và khung giờ');
  if (closes <= opens) throw new AppError('Thời gian đóng phải sau thời gian mở');
  if (caThiCauTrucRepository.callById(id)) throw new AppError('Mã ca thi đã tồn tại');

  let examId = String(data.maDe ?? '').trim();
  let subject = String(data.maMon ?? '').trim();
  if (examId) {
    const exam = caThiCauTrucRepository.examById(examId);
    if (!exam) throw new AppError('Đề thi không tồn tại');
    subject = exam.maMon;
  } else {
    const latest = caThiCauTrucRepository.latestExamBySubject(subject);
    if (!latest) throw new AppError('Môn học chưa có đề thi nào để gắn vào ca thi');
    examId = latest.maDe;
  }

  if (caThiCauTrucRepository.hasOverlappingCall(subject, opens, closes)) {
    throw new AppError('Ca thi bị trùng khung giờ với ca thi khác trong cùng môn');
  }
  caThiCauTrucRepository.createCall(id, name, opens, closes, attempts, status, examId, actor);
  return { maCaThi: id };
}

export function updateCall(id: string, data: Row, actor: string) {
  const existing = caThiCauTrucRepository.callById(id);
  if (!existing) throw new AppError('Không tìm thấy ca thi', 404);

  const name = String(data.tenKyThi ?? existing.tenKyThi).trim();
  const opens = String(data.thoiGianMo ?? existing.thoiGianMo).trim();
  const closes = String(data.thoiGianKetThuc ?? existing.thoiGianKetThuc).trim();
  const attempts = Number(data.soLuotLamToiDa || existing.soLuotLamToiDa || 1);
  const status = String(data.trangThai || existing.trangThai || 'Chờ mở');
  const examId = String(data.maDe ?? existing.maDe).trim();
  const exam = caThiCauTrucRepository.examById(examId);
  if (!exam) throw new AppError('Đề thi không tồn tại');

  if (!name || !opens || !closes) throw new AppError('Vui lòng nhập đầy đủ thông tin ca thi');
  if (closes <= opens) throw new AppError('Thời gian đóng phải sau thời gian mở');
  if (caThiCauTrucRepository.hasOverlappingCall(exam.maMon, opens, closes, id)) {
    throw new AppError('Ca thi bị trùng khung giờ với ca thi khác trong cùng môn');
  }
  caThiCauTrucRepository.updateCall(id, name, opens, closes, attempts, status, examId, actor);
  return { maCaThi: id };
}

export function deleteCall(id: string, actor: string) {
  if (!caThiCauTrucRepository.callById(id)) throw new AppError('Không tìm thấy ca thi', 404);
  try {
    caThiCauTrucRepository.deleteCall(id, actor);
    return { deleted: true };
  } catch {
    throw new AppError('Không thể xóa ca thi đang có bài làm');
  }
}

export function saveQuestion(data: Row, actor: string) {
  const body = String(data.noiDung ?? '').trim();
  const choices = Array.isArray(data.phuongAn) ? data.phuongAn.map(String) : [];
  const correct = Number(data.dapAnDung);
  if (!body || choices.length < 2 || correct < 0 || correct >= choices.length) {
    throw new AppError('Câu hỏi cần nội dung và ít nhất hai phương án');
  }
  const id = newId('CH');
  caThiCauTrucRepository.createQuestion(id, body, data.chuong || 'Chương 1', data.mucDo || 'Nhận biết', String(data.maMon ?? ''), choices, correct, actor);
  return { maCauHoi: id };
}

export function createStructure(data: Row) {
  const id = String(data.maCauTruc ?? '').trim().toUpperCase();
  const subject = String(data.maMon ?? '');
  const total = Number(data.tongSoCau);
  const minutes = Number(data.thoiGianLamBai);
  const input = Array.isArray(data.phanBo) ? data.phanBo : [];
  const rows = input
    .map((a: Row) => ({ chuong: String(a.chuong ?? '').trim(), mucDo: String(a.mucDo ?? '').trim(), soCau: Number(a.soCau) }))
    .filter((a: Row) => a.chuong && a.mucDo && a.soCau > 0);

  if (!id || !subject || total < 1 || minutes < 1 || !rows.length) {
    throw new AppError('Vui lòng nhập mã, môn học, số câu, thời gian và phân bổ');
  }
  if (rows.reduce((sum: number, a: Row) => sum + a.soCau, 0) !== total) {
    throw new AppError('Tổng số câu phân bổ phải bằng tổng số câu của cấu trúc');
  }
  if (new Set(rows.map((a: Row) => `${a.chuong}\0${a.mucDo}`)).size !== rows.length) {
    throw new AppError('Mỗi chương và mức độ chỉ được khai báo một lần');
  }
  if (!caThiCauTrucRepository.subjects().some((s: Row) => s.maMon === subject)) {
    throw new AppError('Môn học không tồn tại');
  }
  caThiCauTrucRepository.createStructure(id, total, minutes, subject, rows);
  return { maCauTruc: id };
}

function parseCorrectIndex(raw: unknown): number {
  const s = String(raw ?? '').trim().toUpperCase();
  if (['A', 'B', 'C', 'D'].includes(s)) return s.charCodeAt(0) - 65;
  const n = Number(s);
  if (Number.isInteger(n) && n >= 1 && n <= 4) return n - 1;
  return -1;
}

export async function importQuestionsFromExcel(fileBase64: string, actor: string) {
  if (!fileBase64) throw new AppError('Vui lòng chọn file Excel (.xlsx)');
  const buffer = Buffer.from(fileBase64, 'base64');
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);

  const sheet = workbook.worksheets[0];
  if (!sheet) throw new AppError('File Excel không có sheet dữ liệu');

  const validSubjects = new Set(caThiCauTrucRepository.subjects().map((s: Row) => String(s.maMon).toUpperCase()));
  let imported = 0;
  let skipped = 0;
  const errors: string[] = [];

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return; // Bỏ qua dòng tiêu đề
    const body = String(row.getCell(1).text ?? '').trim();
    const subject = String(row.getCell(2).text ?? '').trim().toUpperCase();
    const chapter = String(row.getCell(3).text ?? '').trim() || 'Chương 1';
    const level = String(row.getCell(4).text ?? '').trim() || 'Nhận biết';
    const choices = [5, 6, 7, 8].map(col => String(row.getCell(col).text ?? '').trim()).filter(Boolean);
    const correct = parseCorrectIndex(row.getCell(9).text);

    if (!body && !choices.length) return;
    if (!body || !validSubjects.has(subject) || choices.length < 2 || correct < 0 || correct >= choices.length) {
      skipped++;
      errors.push(`Dòng ${rowNumber}: dữ liệu chưa hợp lệ (kiểm tra nội dung, mã môn, phương án, đáp án A/B/C/D)`);
      return;
    }

    caThiCauTrucRepository.createQuestion(newId('CH'), body, chapter, level, subject, choices, correct, actor);
    imported++;
  });

  return { imported, skipped, errors };
}
