import Order from '../models/Order.js';

export const createOrder = async (req, res) => {
  const { items, shippingAddress } = req.body;
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ message: 'No items' });
  const total = items.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const order = await Order.create({ user: req.user.id, items, total, shippingAddress });
  res.status(201).json(order);
};

export const listMyOrders = async (req, res) => {
  const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 }).populate('items.product');
  res.json(orders);
};

export const listAllOrders = async (req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 }).populate('user', 'name email');
  res.json(orders);
};

export const updateOrderStatus = async (req, res) => {
  const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!order) return res.status(404).json({ message: 'Not found' });
  res.json(order);
};
