import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  register,
  login,
  registerHospital,
  loginHospital,
  loginAdmin,
  startGuestSession,
  logout,
  getProfile,
  updateProfile,
  acceptPrivacyConsent,
  getPrivacyData,
  deleteAccount,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { uploadReportFile } from '../middleware/uploadMiddleware.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { message: 'Too many authentication attempts. Please try again later.' },
});

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/hospital/register', authLimiter, uploadReportFile.single('document'), registerHospital);
router.post('/hospital/login', authLimiter, loginHospital);
router.post('/admin/login', authLimiter, loginAdmin);
router.post('/guest', authLimiter, startGuestSession);

router.post('/logout', requireAuth, logout);
router.get('/profile', requireAuth, getProfile);
router.put('/profile', requireAuth, updateProfile);
router.post('/privacy-consent', requireAuth, acceptPrivacyConsent);
router.get('/privacy-data', requireAuth, getPrivacyData);
router.delete('/account', requireAuth, deleteAccount);

export default router;
