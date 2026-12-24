import { Router } from 'express';
import { allowRoles, asyncRoute, type AuthRequest } from '../middleware/auth.middleware.js';
import { listUsers, saveUser, toggleUser, deleteUser } from '../../../application/services/nguoi-dung.service.js';

export const quanLyNguoiDungController = Router();
const admin = allowRoles('QuanTriVien');

quanLyNguoiDungController.get('/users', admin, asyncRoute(req => listUsers(String(req.query.q ?? ''))));
quanLyNguoiDungController.post('/users', admin, asyncRoute(req => saveUser(req.body, (req as AuthRequest).user!.maNguoiDung)));
quanLyNguoiDungController.post('/users/:id/toggle', admin, asyncRoute(req => toggleUser(String(req.params.id), (req as AuthRequest).user!.maNguoiDung)));
quanLyNguoiDungController.delete('/users/:id', admin, asyncRoute(req => deleteUser(String(req.params.id), (req as AuthRequest).user!.maNguoiDung)));
