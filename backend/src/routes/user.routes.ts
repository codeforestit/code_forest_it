import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { authenticate } from '../middlewares/auth';
import { ipBlockMiddleware } from '../middlewares/ipBlock';
import { requireRole } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import {
  inviteUserSchema,
  objectIdParamsSchema,
  updateUserSchema,
} from '../validators/user.validator';

const router = Router();

router.use(ipBlockMiddleware, authenticate, requireRole('super_admin'));

router.get('/', (req, res, next) => userController.list(req, res, next));
router.post('/invite', validate({ body: inviteUserSchema }), (req, res, next) =>
  userController.invite(req, res, next),
);
router.patch(
  '/:id',
  validate({ params: objectIdParamsSchema, body: updateUserSchema }),
  (req, res, next) => userController.update(req, res, next),
);

export const userRoutes = router;
