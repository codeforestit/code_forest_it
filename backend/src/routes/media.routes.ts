import { Router } from 'express';
import { mediaController } from '../controllers/media.controller';
import { authenticate } from '../middlewares/auth';
import { ipBlockMiddleware } from '../middlewares/ipBlock';
import { requireRole } from '../middlewares/rbac';
import { uploadSingleImage } from '../middlewares/upload';
import { validate } from '../middlewares/validate';
import { objectIdParamsSchema } from '../validators/user.validator';

const router = Router();

router.use(ipBlockMiddleware, authenticate, requireRole('super_admin', 'manager', 'content_editor'));

router.get('/', (req, res, next) => mediaController.list(req, res, next));
router.post('/', uploadSingleImage, (req, res, next) => mediaController.upload(req, res, next));
router.delete('/:id', validate({ params: objectIdParamsSchema }), (req, res, next) =>
  mediaController.remove(req, res, next),
);

export const mediaRoutes = router;
