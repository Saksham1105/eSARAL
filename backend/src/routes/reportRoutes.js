import { Router } from 'express';
import {
  uploadAndAnalyzeReport,
  confirmAndAnalyzeReport,
  getDashboardStats,
  listReports,
  getReportById,
  compareReports,
  downloadReportPdf,
  deleteReport,
  deleteReportAnalysis,
} from '../controllers/reportController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { uploadReportFile } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(requireAuth, requireRole('USER'));

router.get('/dashboard', getDashboardStats);
router.get('/compare', compareReports);
router.get('/', listReports);
router.post('/upload', uploadReportFile.single('report'), uploadAndAnalyzeReport);
router.post('/:id/confirm', confirmAndAnalyzeReport);
router.get('/:id/pdf', downloadReportPdf);
router.get('/:id', getReportById);
router.delete('/:id/analysis', deleteReportAnalysis);
router.delete('/:id', deleteReport);

export default router;
