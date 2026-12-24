import { Router } from 'express';
import { allowRoles, asyncRoute } from '../middleware/auth.middleware.js';
import { createExam } from '../../../application/services/tao-de-thi.service.js';
import { activeAttempt, getAttempt, joinExam, saveAnswer, submitExam } from '../../../application/services/lam-bai-thi.service.js';

export const deThiLamBaiController = Router();
const staff = allowRoles('GiaoVien', 'QuanTriVien');
const student = allowRoles('HocSinh');

deThiLamBaiController.post('/exams', staff, asyncRoute(req => createExam(req.body, req.user!.maNguoiDung)));
deThiLamBaiController.post('/calls/:id/join', student, asyncRoute(req => joinExam(String(req.params.id), req.user!.maNguoiDung)));
deThiLamBaiController.get('/attempts/active', student, asyncRoute(req => activeAttempt(req.user!.maNguoiDung)));
deThiLamBaiController.get('/attempts/:id', student, asyncRoute(req => getAttempt(String(req.params.id), req.user!.maNguoiDung)));
deThiLamBaiController.post('/attempts/:id/answer', student, asyncRoute(req => saveAnswer(String(req.params.id), req.user!.maNguoiDung, req.body)));
deThiLamBaiController.post('/attempts/:id/submit', student, asyncRoute(req => submitExam(String(req.params.id), req.user!.maNguoiDung)));
