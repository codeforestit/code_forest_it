import { Router } from 'express';
import { cmsController } from '../controllers/cms.controller';
import { authenticate } from '../middlewares/auth';
import { ipBlockMiddleware } from '../middlewares/ipBlock';
import { requireRole } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import { updateSiteSettingsSchema } from '../validators/cms.validator';

const router = Router();

router.use(ipBlockMiddleware, authenticate, requireRole('super_admin', 'manager', 'content_editor'));

router.put('/', validate({ body: updateSiteSettingsSchema }), (req, res, next) =>
  cmsController.updateSiteSettings(req, res, next),
);

export const siteSettingsRoutes = router;
