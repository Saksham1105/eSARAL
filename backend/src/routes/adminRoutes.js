import { Router } from 'express';
import {
  getAdminOverview,
  listHospitals,
  approveHospital,
  rejectHospital,
  suspendHospital,
  reactivateHospital,
  listUsers,
  toggleUserStatus,
  getAdminAuditLogs,
  getAdminReportsMetadata,
} from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth, requireRole('SUPER_ADMIN'));

router.get('/overview', getAdminOverview);
router.get('/hospitals', listHospitals);
router.post('/hospitals/:id/approve', approveHospital);
router.post('/hospitals/:id/reject', rejectHospital);
router.post('/hospitals/:id/suspend', suspendHospital);
router.post('/hospitals/:id/reactivate', reactivateHospital);
router.get('/users', listUsers);
router.post('/users/:id/:action(suspend|reactivate)', toggleUserStatus);
router.get('/audit-logs', getAdminAuditLogs);
router.get('/reports', getAdminReportsMetadata);

export default router;
