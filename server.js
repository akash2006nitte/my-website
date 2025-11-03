import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import cors from 'cors';

import connectDB from './src/config/db.js';
import authRoutes from './src/routes/auth.routes.js';
import productRoutes from './src/routes/product.routes.js';
import cartRoutes from './src/routes/cart.routes.js';
import orderRoutes from './src/routes/order.routes.js';
import adminRoutes from './src/routes/admin.routes.js';

dotenv.config();
const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors({ origin: true, credentials: true }));

// Database
await connectDB();

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// Static site (serve existing files unchanged)
app.use(express.static(path.join(__dirname, 'public')));

// Single page fallbacks to existing files if direct paths are used
const staticFiles = [
  'index.html','login.html','logout.html','register.html','dashboard.html','product.html','cart.html','checkout.html','orders.html','notification.html',
  'admin-login.html','admin-dashboard.html','admin-orders.html','admin-customers.html','add-product.html','admin-logout.html'
];
staticFiles.forEach(file => {
  app.get('/' + file, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', file));
  });
});

// 404 for API
app.use('/api', (req,res) => res.status(404).json({ message: 'API route not found' }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
