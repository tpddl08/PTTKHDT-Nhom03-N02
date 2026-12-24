import { Router } from 'express';
import { authenticate, asyncRoute } from './middleware/auth.middleware.js';
import { currentUser } from '../../application/services/nguoi-dung.service.js';
import { dashboard } from '../../application/services/bao-cao-ket-qua.service.js';
import { authController } from './controllers/dang-nhap.controller.js';
import { quanLyNguoiDungController } from './controllers/quan-ly-nguoi-dung.controller.js';
import { quanLyCaThiController } from './controllers/quan-ly-ca-thi.controller.js';
import { deThiLamBaiController } from './controllers/de-thi-va-lam-bai.controller.js';
import { resultsController } from './controllers/ket-qua-bao-cao.controller.js';

export const router = Router();
router.use(authController);
router.use(authenticate);
router.get('/me', asyncRoute(req => currentUser(req.user!.maNguoiDung)));
router.get('/dashboard', asyncRoute(() => dashboard()));
router.use(quanLyNguoiDungController, quanLyCaThiController, deThiLamBaiController, resultsController);
