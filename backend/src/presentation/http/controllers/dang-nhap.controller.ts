import { Router } from 'express';
import { asyncRoute } from '../middleware/auth.middleware.js';
import { login } from '../../../application/services/nguoi-dung.service.js';
export const authController=Router();
authController.post('/login',asyncRoute((req,res)=>res.json(login(String(req.body.maNguoiDung??''),String(req.body.matKhau??'')))));
