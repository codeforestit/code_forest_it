import { Router } from 'express';
import { leadController } from '../controllers/lead.controller';
import { authenticate } from '../middlewares/auth';
import { ipBlockMiddleware } from '../middlewares/ipBlock';
import { requireRole } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import {
  addLeadNoteSchema,
  createManualLeadSchema,
  listLeadsQuerySchema,
  updateLeadSchema,
} from '../validators/lead.validator';
import { objectIdParamsSchema } from '../validators/user.validator';

const router = Router();

router.use(ipBlockMiddleware, authenticate, requireRole('super_admin', 'manager', 'sales_rep'));

router.get('/', validate({ query: listLeadsQuerySchema }), (req, res, next) =>
  leadController.list(req, res, next),
);

router.post('/', validate({ body: createManualLeadSchema }), (req, res, next) =>
  leadController.createManual(req, res, next),
);

router.get('/:id', validate({ params: objectIdParamsSchema }), (req, res, next) =>
  leadController.getById(req, res, next),
);

router.patch(
  '/:id',
  validate({ params: objectIdParamsSchema, body: updateLeadSchema }),
  (req, res, next) => leadController.update(req, res, next),
);

router.post(
  '/:id/notes',
  validate({ params: objectIdParamsSchema, body: addLeadNoteSchema }),
  (req, res, next) => leadController.addNote(req, res, next),
);

export const leadRoutes = router;
