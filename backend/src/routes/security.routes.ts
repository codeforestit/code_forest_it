import { Router } from 'express';
import { securityController } from '../controllers/security.controller';
import { authenticate } from '../middlewares/auth';
import { ipBlockMiddleware } from '../middlewares/ipBlock';
import { requireRole } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import { blockIpSchema, paginationQuerySchema } from '../validators/security.validator';
import { objectIdParamsSchema } from '../validators/user.validator';

const router = Router();

router.use(ipBlockMiddleware, authenticate, requireRole('super_admin'));

router.get('/events', validate({ query: paginationQuerySchema }), (req, res, next) =>
  securityController.listEvents(req, res, next),
);

router.get('/sessions', validate({ query: paginationQuerySchema }), (req, res, next) =>
  securityController.listSessions(req, res, next),
);

router.delete('/sessions/:id', validate({ params: objectIdParamsSchema }), (req, res, next) =>
  securityController.revokeSession(req, res, next),
);

router.get('/blocked-ips', (req, res, next) =>
  securityController.listBlockedIps(req, res, next),
);

router.post('/blocked-ips', validate({ body: blockIpSchema }), (req, res, next) =>
  securityController.blockIp(req, res, next),
);

router.delete('/blocked-ips/:id', validate({ params: objectIdParamsSchema }), (req, res, next) =>
  securityController.unblockIp(req, res, next),
);

export const securityRoutes = router;
