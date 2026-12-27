import { Router } from 'express';
import { emailController } from '../controllers/email.controller';
import { authenticate } from '../middlewares/auth';
import { ipBlockMiddleware } from '../middlewares/ipBlock';
import { requireRole } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import { listEmailsQuerySchema, sendCustomEmailSchema } from '../validators/email.validator';
import { objectIdParamsSchema } from '../validators/user.validator';

const router = Router();

router.use(ipBlockMiddleware, authenticate, requireRole('super_admin', 'manager', 'sales_rep'));

router.get('/', validate({ query: listEmailsQuerySchema }), (req, res, next) =>
  emailController.list(req, res, next),
);

router.post('/send', validate({ body: sendCustomEmailSchema }), (req, res, next) =>
  emailController.send(req, res, next),
);

router.post('/retry/:id', validate({ params: objectIdParamsSchema }), (req, res, next) =>
  emailController.retry(req, res, next),
);

export const emailRoutes = router;
