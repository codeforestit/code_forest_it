import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth';
import { ipBlockMiddleware } from '../middlewares/ipBlock';
import { authLoginLimiter, publicPostLimiter } from '../middlewares/rateLimiter';
import { validate } from '../middlewares/validate';
import {
  acceptInviteSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
} from '../validators/auth.validator';

const router = Router();

router.use(ipBlockMiddleware);

router.post('/login', authLoginLimiter, validate({ body: loginSchema }), (req, res, next) =>
  authController.login(req, res, next),
);
router.post('/refresh', (req, res, next) => authController.refresh(req, res, next));
router.post('/logout', authenticate, (req, res, next) => authController.logout(req, res, next));
router.get('/me', authenticate, (req, res, next) => authController.me(req, res, next));
router.post(
  '/accept-invite',
  publicPostLimiter,
  validate({ body: acceptInviteSchema }),
  (req, res, next) => authController.acceptInvite(req, res, next),
);
router.post(
  '/forgot-password',
  publicPostLimiter,
  validate({ body: forgotPasswordSchema }),
  (req, res, next) => authController.forgotPassword(req, res, next),
);
router.post(
  '/reset-password',
  publicPostLimiter,
  validate({ body: resetPasswordSchema }),
  (req, res, next) => authController.resetPassword(req, res, next),
);

export const authRoutes = router;
