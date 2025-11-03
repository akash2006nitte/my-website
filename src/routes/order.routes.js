import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { createOrder, listAllOrders, listMyOrders, updateOrderStatus } from '../controllers/order.controller.js';

const router = Router();

router.post('/', requireAuth, createOrder);
router.get('/me', requireAuth, listMyOrders);
router.get('/', requireAuth, requireAdmin, listAllOrders);
router.put('/:id/status', requireAuth, requireAdmin, updateOrderStatus);

export default router;
