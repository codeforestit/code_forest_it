import { Router } from 'express';
import { analyticsController } from '../controllers/analytics.controller';
import { authenticate } from '../middlewares/auth';
import { ipBlockMiddleware } from '../middlewares/ipBlock';
import { requireRole } from '../middlewares/rbac';

const router = Router();

router.use(
  ipBlockMiddleware,
  authenticate,
  requireRole('super_admin', 'manager', 'content_editor', 'sales_rep'),
);

router.get('/dashboard/kpis', (req, res, next) => analyticsController.getKpis(req, res, next));
router.get('/analytics/traffic', (req, res, next) =>
  analyticsController.getTraffic(req, res, next),
);

export const dashboardRoutes = router;
