import { Router } from 'express';
import {
  getChatHistory,
  sendChatMessage,
  clearChatHistory,
  clearAllChats,
} from '../controllers/chatController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth, requireRole('USER'));

router.delete('/all', clearAllChats);
router.get('/:reportId', getChatHistory);
router.post('/:reportId', sendChatMessage);
router.delete('/:reportId', clearChatHistory);

export default router;
