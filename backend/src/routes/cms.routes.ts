import { Router } from 'express';
import { cmsController } from '../controllers/cms.controller';
import { authenticate } from '../middlewares/auth';
import { ipBlockMiddleware } from '../middlewares/ipBlock';
import { requireRole } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import {
  createCmsItemSchema,
  listAdminCmsQuerySchema,
  updateCmsItemSchema,
} from '../validators/cms.validator';
import { objectIdParamsSchema } from '../validators/user.validator';

const router = Router();

router.use(ipBlockMiddleware, authenticate);

// Sales Rep has read-only access to list CMS items; writes/preview are restricted to super_admin & content_editor
router.get(
  '/',
  requireRole('super_admin', 'manager', 'content_editor', 'sales_rep'),
  validate({ query: listAdminCmsQuerySchema }),
  (req, res, next) => cmsController.list(req, res, next),
);

router.get(
  '/:id/preview',
  requireRole('super_admin', 'manager', 'content_editor'),
  validate({ params: objectIdParamsSchema }),
  (req, res, next) => cmsController.preview(req, res, next),
);

router.post(
  '/',
  requireRole('super_admin', 'manager', 'content_editor'),
  validate({ body: createCmsItemSchema }),
  (req, res, next) => cmsController.create(req, res, next),
);

router.patch(
  '/:id',
  requireRole('super_admin', 'manager', 'content_editor'),
  validate({ params: objectIdParamsSchema, body: updateCmsItemSchema }),
  (req, res, next) => cmsController.update(req, res, next),
);

router.delete(
  '/:id',
  requireRole('super_admin', 'manager', 'content_editor'),
  validate({ params: objectIdParamsSchema }),
  (req, res, next) => cmsController.remove(req, res, next),
);

export const cmsRoutes = router;
