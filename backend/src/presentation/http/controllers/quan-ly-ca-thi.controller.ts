import { Router } from 'express';
import { allowRoles, asyncRoute } from '../middleware/auth.middleware.js';
import {
  calls, createCall, updateCall, deleteCall,
  createSubject, updateSubject, deleteSubject,
  createStructure, exams, questions, saveQuestion,
  importQuestionsFromExcel, structures, subjects,
} from '../../../application/services/ca-thi-va-cau-truc.service.js';

export const quanLyCaThiController = Router();
const admin = allowRoles('QuanTriVien');
const staff = allowRoles('GiaoVien', 'QuanTriVien');

quanLyCaThiController.get('/subjects', asyncRoute(() => subjects()));
quanLyCaThiController.post('/subjects', admin, asyncRoute(req => createSubject(req.body)));
quanLyCaThiController.put('/subjects/:id', admin, asyncRoute(req => updateSubject(String(req.params.id), req.body)));
quanLyCaThiController.delete('/subjects/:id', admin, asyncRoute(req => deleteSubject(String(req.params.id))));

quanLyCaThiController.get('/exams', staff, asyncRoute(() => exams()));

quanLyCaThiController.get('/calls', asyncRoute(() => calls()));
quanLyCaThiController.post('/calls', admin, asyncRoute(req => createCall(req.body, req.user!.maNguoiDung)));
quanLyCaThiController.put('/calls/:id', admin, asyncRoute(req => updateCall(String(req.params.id), req.body, req.user!.maNguoiDung)));
quanLyCaThiController.delete('/calls/:id', admin, asyncRoute(req => deleteCall(String(req.params.id), req.user!.maNguoiDung)));

quanLyCaThiController.get('/structures', staff, asyncRoute(() => structures()));
quanLyCaThiController.post('/structures', staff, asyncRoute(req => createStructure(req.body)));

quanLyCaThiController.get('/questions', staff, asyncRoute(() => questions()));
quanLyCaThiController.post('/questions', staff, asyncRoute(req => saveQuestion(req.body, req.user!.maNguoiDung)));
quanLyCaThiController.post('/questions/import', staff, asyncRoute(req => importQuestionsFromExcel(String(req.body.fileBase64 ?? ''), req.user!.maNguoiDung)));
