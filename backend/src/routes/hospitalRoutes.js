import { Router } from 'express';
import {
  getHospitalOverview,
  getHospitalProfile,
  updateHospitalProfile,
  listHospitalPatients,
  createHospitalPatient,
  getHospitalPatientDetail,
  updatePatientConsent,
  uploadHospitalPatientReport,
  listHospitalReports,
  getHospitalReportById,
  confirmHospitalReport,
  compareHospitalPatientReports,
  downloadHospitalReportPdf,
  getHospitalChatHistory,
  sendHospitalChatMessage,
  clearHospitalChatHistory,
  getHospitalAuditLogs,
} from '../controllers/hospitalController.js';
import {
  requireAuth,
  requireRole,
  requireApprovedHospital,
} from '../middleware/authMiddleware.js';
import { uploadReportFile } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(requireAuth, requireRole('HOSPITAL'));

// Profile is readable even when pending/rejected so status can be checked, but updates & operational endpoints require APPROVED
router.get('/profile', getHospitalProfile);

router.use(requireApprovedHospital);

router.get('/overview', getHospitalOverview);
router.put('/profile', updateHospitalProfile);
router.get('/patients', listHospitalPatients);
router.post('/patients', createHospitalPatient);
router.get('/patients/:patientId', getHospitalPatientDetail);
router.post('/patients/:patientId/consent/:action(grant|revoke)', updatePatientConsent);
router.post(
  '/patients/:patientId/reports/upload',
  uploadReportFile.single('report'),
  uploadHospitalPatientReport
);
router.get('/patients/:patientId/reports/compare', compareHospitalPatientReports);
router.get('/reports', listHospitalReports);
router.get('/reports/:reportId', getHospitalReportById);
router.post('/reports/:reportId/confirm', confirmHospitalReport);
router.get('/reports/:reportId/pdf', downloadHospitalReportPdf);
router.get('/chat/:reportId', getHospitalChatHistory);
router.post('/chat/:reportId', sendHospitalChatMessage);
router.delete('/chat/:reportId', clearHospitalChatHistory);
router.get('/audit-logs', getHospitalAuditLogs);

export default router;
