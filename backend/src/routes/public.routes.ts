import { Router } from 'express';
import { publicController } from '../controllers/public.controller';
import { ipBlockMiddleware } from '../middlewares/ipBlock';
import { publicGetLimiter, publicPostLimiter } from '../middlewares/rateLimiter';
import { validate } from '../middlewares/validate';
import {
  bookedSlotsQuerySchema,
  clickEventSchema,
  listPublicCmsQuerySchema,
  publicCmsLocaleQuerySchema,
  publicCmsSlugParamsSchema,
  submitPublicLeadSchema,
} from '../validators/public.validator';

const router = Router();

// Public GET endpoints (never blocked by ipBlockMiddleware)
router.get(
  '/site-settings',
  publicGetLimiter,
  validate({ query: publicCmsLocaleQuerySchema }),
  (req, res, next) => publicController.getSiteSettings(req, res, next),
);

router.get(
  '/cms',
  publicGetLimiter,
  validate({ query: listPublicCmsQuerySchema }),
  (req, res, next) => publicController.listCms(req, res, next),
);

router.get(
  '/cms/:entityType/:slug',
  publicGetLimiter,
  validate({ params: publicCmsSlugParamsSchema, query: publicCmsLocaleQuerySchema }),
  (req, res, next) => publicController.getCmsBySlug(req, res, next),
);

router.get(
  '/bookings/slots',
  publicGetLimiter,
  validate({ query: bookedSlotsQuerySchema }),
  (req, res, next) => publicController.getBookedSlots(req, res, next),
);

// Public POST endpoints
router.post(
  '/leads',
  ipBlockMiddleware,
  publicPostLimiter,
  validate({ body: submitPublicLeadSchema }),
  (req, res, next) => publicController.submitLead(req, res, next),
);

router.post(
  '/events',
  publicGetLimiter,
  validate({ body: clickEventSchema }),
  (req, res, next) => publicController.recordEvent(req, res, next),
);

export const publicRoutes = router;
