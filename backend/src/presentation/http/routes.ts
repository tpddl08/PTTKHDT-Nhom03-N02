import { Router } from 'express';
import { authenticate, asyncRoute } from './middleware/auth.middleware.js';
import { currentUser } from '../../application/services/nguoi-dung.service.js';
import { dashboard } from '../../application/services/bao-cao-ket-qua.service.js';
import { authController } from './controllers/dang-nhap.controller.js';
import { userManagementController } from './controllers/quan-tri-nguoi-dung.controller.js';
import { catalogController } from './controllers/danh-muc.controller.js';
import { examController } from './controllers/thi-trac-nghiem.controller.js';
import { resultsController } from './controllers/ket-qua-bao-cao.controller.js';

export const router=Router();
router.use(authController);
router.use(authenticate);
router.get('/me',asyncRoute(req=>currentUser(req.user!.maNguoiDung)));
router.get('/dashboard',asyncRoute(()=>dashboard()));
router.use(userManagementController,catalogController,examController,resultsController);
