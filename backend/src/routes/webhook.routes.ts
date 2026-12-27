import { Router } from 'express';
import { webhookController } from '../controllers/webhook.controller';

const router = Router();

router.post('/calendly', (req, res, next) => webhookController.calendly(req, res, next));

export const webhookRoutes = router;
