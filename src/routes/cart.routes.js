import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

// In-memory cart per user session in DB would be better; here minimal endpoints for client integration.
const carts = new Map(); // userId -> { items: [] }

const router = Router();

router.get('/', requireAuth, (req, res) => {
  const cart = carts.get(req.user.id) || { items: [] };
  res.json(cart);
});

router.post('/', requireAuth, (req, res) => {
  const { productId, quantity, price, title, image } = req.body;
  const cart = carts.get(req.user.id) || { items: [] };
  const idx = cart.items.findIndex(i => i.productId === productId);
  if (idx >= 0) cart.items[idx].quantity += quantity; else cart.items.push({ productId, quantity, price, title, image });
  carts.set(req.user.id, cart);
  res.json(cart);
});

router.delete('/:productId', requireAuth, (req, res) => {
  const cart = carts.get(req.user.id) || { items: [] };
  cart.items = cart.items.filter(i => i.productId !== req.params.productId);
  carts.set(req.user.id, cart);
  res.json(cart);
});

export default router;
