const express = require('express');
const rateLimit = require('express-rate-limit');
const upload = require('../middleware/upload');
const { requireAuth, requireRole, requireApprovedSeller } = require('../middleware/auth');

const authCtrl = require('../controllers/authController');
const catCtrl = require('../controllers/categoryController');
const prodCtrl = require('../controllers/productController');
const sellerCtrl = require('../controllers/sellerController');
const cartCtrl = require('../controllers/cartController');
const wishCtrl = require('../controllers/wishlistController');
const addrCtrl = require('../controllers/addressController');
const orderCtrl = require('../controllers/orderController');
const reviewCtrl = require('../controllers/reviewController');
const notifCtrl = require('../controllers/notificationController');
const customReqCtrl = require('../controllers/customRequestController');
const adminCtrl = require('../controllers/adminController');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please wait a few minutes.' },
});

// Health
router.get('/health', (_req, res) => {
  const { mongoose } = require('../config/db');
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    status: 'ok',
    service: 'HerNest Market API',
    database: {
      engine: 'mongodb',
      state: states[mongoose.connection.readyState] || 'unknown',
      name: mongoose.connection.name || null,
    },
    timestamp: new Date().toISOString(),
  });
});

// Auth
router.post('/auth/register', authLimiter, authCtrl.registerCustomer);
router.post(
  '/auth/register-seller',
  authLimiter,
  upload.fields([
    { name: 'profileImage', maxCount: 1 },
    { name: 'idDocument', maxCount: 1 },
    { name: 'sampleDocument', maxCount: 1 },
    { name: 'productImages', maxCount: 5 },
  ]),
  authCtrl.registerSeller
);
router.post('/auth/login', authLimiter, authCtrl.login);
router.post('/auth/logout', authCtrl.logout);
router.get('/auth/me', requireAuth, authCtrl.getMe);
router.put('/auth/profile', requireAuth, upload.single('avatar'), authCtrl.updateProfile);

// Categories (Public)
router.get('/categories', catCtrl.listCategories);

// Products (Public)
router.get('/products', prodCtrl.listProducts);
router.get('/products/:idOrSlug', prodCtrl.getProductById);

// Sellers (Public)
router.get('/sellers', sellerCtrl.listPublicSellers);
router.get('/sellers/:slugOrId', sellerCtrl.getPublicSellerBySlug);

// Cart (Authenticated)
router.get('/cart', requireAuth, cartCtrl.getCart);
router.post('/cart', requireAuth, cartCtrl.addToCart);
router.put('/cart/:itemId', requireAuth, cartCtrl.updateCartItem);
router.delete('/cart/:itemId', requireAuth, cartCtrl.removeCartItem);
router.delete('/cart', requireAuth, cartCtrl.clearCart);

// Wishlist (Authenticated)
router.get('/wishlist', requireAuth, wishCtrl.getWishlist);
router.post('/wishlist/toggle', requireAuth, wishCtrl.toggleWishlist);
router.delete('/wishlist/:productId', requireAuth, wishCtrl.removeWishlistItem);

// Addresses (Authenticated)
router.get('/addresses', requireAuth, addrCtrl.listAddresses);
router.post('/addresses', requireAuth, addrCtrl.createAddress);
router.put('/addresses/:id', requireAuth, addrCtrl.updateAddress);
router.delete('/addresses/:id', requireAuth, addrCtrl.deleteAddress);

// Orders & Payments (Customer / Authenticated)
router.get('/orders/my', requireAuth, orderCtrl.listMyOrders);
router.post('/orders', requireAuth, orderCtrl.createOrder);
router.post('/orders/verify-payment', requireAuth, orderCtrl.verifyPayment);
router.post('/orders/:id/cancel', requireAuth, orderCtrl.cancelMyOrder);
router.get('/payments/my', requireAuth, orderCtrl.getMyPayments);

// Reviews (Authenticated)
router.post('/reviews', requireAuth, reviewCtrl.createOrUpdateReview);

// Custom Requests (Customer + Seller)
router.post('/custom-requests', requireAuth, customReqCtrl.createCustomRequest);
router.get('/custom-requests/my', requireAuth, customReqCtrl.listMyCustomRequests);

// Notifications (Authenticated)
router.get('/notifications', requireAuth, notifCtrl.listNotifications);
router.put('/notifications/read-all', requireAuth, notifCtrl.markAllRead);
router.put('/notifications/:id/read', requireAuth, notifCtrl.markRead);

// Seller Workspace (Seller only; mutations require approval)
router.get('/seller/dashboard', requireAuth, requireRole('SELLER'), sellerCtrl.getSellerDashboard);
router.put(
  '/seller/profile',
  requireAuth,
  requireRole('SELLER'),
  upload.single('profileImage'),
  sellerCtrl.updateSellerProfile
);
router.post(
  '/seller/availability',
  requireAuth,
  requireRole('SELLER'),
  requireApprovedSeller,
  sellerCtrl.toggleAvailability
);
router.get(
  '/seller/products',
  requireAuth,
  requireRole('SELLER'),
  prodCtrl.listMySellerProducts
);
router.post(
  '/seller/products',
  requireAuth,
  requireRole('SELLER'),
  requireApprovedSeller,
  upload.array('images', 5),
  prodCtrl.createProduct
);
router.put(
  '/seller/products/:id',
  requireAuth,
  requireRole('SELLER'),
  requireApprovedSeller,
  upload.array('images', 5),
  prodCtrl.updateProduct
);
router.delete(
  '/seller/products/:id',
  requireAuth,
  requireRole('SELLER'),
  requireApprovedSeller,
  prodCtrl.deleteProduct
);
router.put(
  '/seller/order-items/:orderItemId/status',
  requireAuth,
  requireRole('SELLER'),
  requireApprovedSeller,
  orderCtrl.updateOrderItemStatusBySeller
);
router.put(
  '/seller/custom-requests/:id',
  requireAuth,
  requireRole('SELLER'),
  requireApprovedSeller,
  customReqCtrl.respondCustomRequest
);

// Admin Governance (Admin only)
router.get('/admin/overview', requireAuth, requireRole('ADMIN'), adminCtrl.getAdminOverview);
router.get('/admin/seller-applications', requireAuth, requireRole('ADMIN'), adminCtrl.listSellerApplications);
router.put('/admin/seller-applications/:id', requireAuth, requireRole('ADMIN'), adminCtrl.reviewSellerApplication);
router.get('/admin/users', requireAuth, requireRole('ADMIN'), adminCtrl.listUsers);
router.put('/admin/users/:id/toggle-status', requireAuth, requireRole('ADMIN'), adminCtrl.toggleUserStatus);
router.get('/admin/products', requireAuth, requireRole('ADMIN'), adminCtrl.listAllProductsAdmin);
router.put('/admin/products/:id/moderate', requireAuth, requireRole('ADMIN'), adminCtrl.moderateProduct);
router.delete('/admin/products/:id', requireAuth, requireRole('ADMIN'), prodCtrl.deleteProduct);
router.get('/admin/orders', requireAuth, requireRole('ADMIN'), adminCtrl.listAllOrdersAdmin);
router.get('/admin/categories', requireAuth, requireRole('ADMIN'), catCtrl.listAllCategoriesAdmin);
router.post('/admin/categories', requireAuth, requireRole('ADMIN'), catCtrl.createCategory);
router.put('/admin/categories/:id', requireAuth, requireRole('ADMIN'), catCtrl.updateCategory);
router.delete('/admin/categories/:id', requireAuth, requireRole('ADMIN'), catCtrl.deleteCategory);

module.exports = router;
