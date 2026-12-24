import { Router } from 'express';
import ExcelJS from 'exceljs';
import { allowRoles, asyncRoute } from '../middleware/auth.middleware.js';
import { report, saveExportedReport } from '../../../application/services/bao-cao-ket-qua.service.js';
import { results, reviewAttempt } from '../../../application/services/lam-bai-thi.service.js';

export const resultsController = Router();
const staff = allowRoles('GiaoVien', 'QuanTriVien');
const student = allowRoles('HocSinh');

resultsController.get('/results', asyncRoute(req => {
  if (req.user!.loaiNguoiDung === 'HocSinh') return results(req.user!.maNguoiDung);
  return results(String(req.query.user ?? ''));
}));

resultsController.get('/results/:id/review', student, asyncRoute(req => reviewAttempt(String(req.params.id), req.user!.maNguoiDung)));

resultsController.get('/reports', staff, asyncRoute(req => report(String(req.query.call ?? ''), String(req.query.from ?? ''), String(req.query.to ?? ''))));

resultsController.post('/reports/export', staff, asyncRoute(async (req, res) => {
  const from = String(req.body.tuNgay ?? '');
  const to = String(req.body.denNgay ?? '');
  const { rows } = report(String(req.body.maCaThi ?? ''), from, to);

  saveExportedReport(from, to, req.user!.maNguoiDung, rows.map(row => String(row.maBaiLam)));

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Bảng điểm');
  sheet.addRow(['Mã số học sinh', 'Họ và tên', 'Ngày sinh', 'Thời gian nộp bài', 'Điểm']);
  rows.forEach(row => sheet.addRow([row.maHS, row.hoTen, row.ngaySinh, row.thoiDiemNop, row.diem]));
  sheet.getRow(1).font = { bold: true };
  sheet.columns = [{ width: 20 }, { width: 28 }, { width: 18 }, { width: 28 }, { width: 12 }];

  const file = await workbook.xlsx.writeBuffer();
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="bang-diem.xlsx"');
  res.send(Buffer.from(file));
}));
