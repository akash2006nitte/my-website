import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import User from '../models/User.js';
import Order from '../models/Order.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/customers', async (req, res) => {
  const users = await User.find({ role: 'user' }).select('-passwordHash');
  res.json(users);
});

router.get('/orders', async (req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 }).populate('user', 'name email');
  res.json(orders);
});

export default router;
