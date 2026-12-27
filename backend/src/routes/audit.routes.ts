import { Router } from 'express';
import { securityController } from '../controllers/security.controller';
import { authenticate } from '../middlewares/auth';
import { ipBlockMiddleware } from '../middlewares/ipBlock';
import { requireRole } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import { paginationQuerySchema } from '../validators/security.validator';

const router = Router();

// Strictly read-only, append-only Audit Logs for super_admin
router.use(ipBlockMiddleware, authenticate, requireRole('super_admin'));

router.get('/', validate({ query: paginationQuerySchema }), (req, res, next) =>
  securityController.listAuditLogs(req, res, next),
);

export const auditRoutes = router;
