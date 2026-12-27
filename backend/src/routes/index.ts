import { Router } from 'express';
import { auditRoutes } from './audit.routes';
import { authRoutes } from './auth.routes';
import { cmsRoutes } from './cms.routes';
import { dashboardRoutes } from './dashboard.routes';
import { emailRoutes } from './email.routes';
import { internalRoutes } from './internal.routes';
import { leadRoutes } from './lead.routes';
import { mediaRoutes } from './media.routes';
import { publicRoutes } from './public.routes';
import { securityRoutes } from './security.routes';
import { siteSettingsRoutes } from './siteSettings.routes';
import { userRoutes } from './user.routes';
import { webhookRoutes } from './webhook.routes';

const router = Router();

router.use('/public', publicRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/internal', internalRoutes);
router.use('/auth', authRoutes);
router.use('/admin', dashboardRoutes);
router.use('/admin/users', userRoutes);
router.use('/admin/cms', cmsRoutes);
router.use('/admin/site-settings', siteSettingsRoutes);
router.use('/admin/media', mediaRoutes);
router.use('/admin/leads', leadRoutes);
router.use('/admin/emails', emailRoutes);
router.use('/admin/security', securityRoutes);
router.use('/admin/audit-logs', auditRoutes);

export const v1Router = router;
