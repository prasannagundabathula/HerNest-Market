/**
 * Comprehensive End-to-End Integration Test Suite for HerNest Market API + MongoDB.
 * Uses a fresh in-memory MongoDB server (mongodb-memory-server) so it runs cleanly
 * without modifying any production/local database.
 */
const assert = require('assert');
const { connectDB, disconnectDB } = require('../src/config/db');
const { seedDatabase } = require('../src/seed');
const app = require('../src/app');

function extractCookie(res) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  for (const c of raw) {
    if (c.startsWith('hernest_token=')) {
      return c.split(';')[0];
    }
  }
  return '';
}

async function api(baseUrl, path, { method = 'GET', body, cookie = '' } = {}) {
  const headers = {};
  if (cookie) headers.Cookie = cookie;
  let finalBody;
  if (body instanceof FormData) {
    finalBody = body;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    finalBody = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${path}`, { method, headers, body: finalBody });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, cookie: extractCookie(res) };
}

async function run() {
  process.env.USE_IN_MEMORY_DB = 'true';
  await connectDB();
  await seedDatabase({ closeConnection: false });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  let passed = 0;

  const check = (name, cond, extra = '') => {
    assert(cond, `FAILED: ${name} ${extra}`);
    console.log(`  PASS  ${name}`);
    passed += 1;
  };

  try {
    console.log('\n--- 1. Health & Public Catalog ---');
    const health = await api(baseUrl, '/health');
    check('Health endpoint reports MongoDB connected', health.status === 200 && health.data.database?.state === 'connected', JSON.stringify(health.data));

    const cats = await api(baseUrl, '/categories');
    check('Categories seeded (6)', cats.status === 200 && cats.data.categories.length === 6);

    const prods = await api(baseUrl, '/products');
    check('Approved products visible (10)', prods.status === 200 && prods.data.products.length === 10, `got ${prods.data.products?.length}`);

    const filtered = await api(baseUrl, '/products?category=bakery-desserts&sort=price_asc');
    check('Category & sort filter works', filtered.status === 200 && filtered.data.products.length >= 1 && filtered.data.products.every((p) => p.category.slug === 'bakery-desserts'));

    const searched = await api(baseUrl, '/products?q=avakaya');
    check('Product search works', searched.status === 200 && searched.data.products.length === 1);

    const detail = await api(baseUrl, '/products/konaseema-avakaya-pickle');
    check('Product detail + reviews load', detail.status === 200 && detail.data.product.reviews.length >= 1);

    const sellers = await api(baseUrl, '/sellers');
    check('Approved sellers visible (6)', sellers.status === 200 && sellers.data.sellers.length === 6);

    console.log('\n--- 2. Auth Guards & RBAC ---');
    check('Unauthenticated /auth/me blocked (401)', (await api(baseUrl, '/auth/me')).status === 401);
    check('Unauthenticated /admin/overview blocked (401)', (await api(baseUrl, '/admin/overview')).status === 401);
    check('Unauthenticated /seller/dashboard blocked (401)', (await api(baseUrl, '/seller/dashboard')).status === 401);

    console.log('\n--- 3. Customer Registration, Login, Cart, Wishlist, Order ---');
    const badLogin = await api(baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'kavya.reddy@example.in', password: 'WrongPassword!' },
    });
    check('Invalid password rejected (401)', badLogin.status === 401);

    const custLogin = await api(baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'kavya.reddy@example.in', password: 'Customer@12345' },
    });
    check('Customer login succeeds with cookie', custLogin.status === 200 && Boolean(custLogin.cookie));
    const custCookie = custLogin.cookie;

    check('Customer forbidden from /admin/overview (403)', (await api(baseUrl, '/admin/overview', { cookie: custCookie })).status === 403);
    check('Customer forbidden from /seller/dashboard (403)', (await api(baseUrl, '/seller/dashboard', { cookie: custCookie })).status === 403);

    const pickleId = searched.data.products[0].id;
    const wishToggle1 = await api(baseUrl, '/wishlist/toggle', { method: 'POST', cookie: custCookie, body: { productId: pickleId } });
    const wishToggle2 = await api(baseUrl, '/wishlist/toggle', { method: 'POST', cookie: custCookie, body: { productId: pickleId } });
    check('Wishlist toggle off & on works', wishToggle1.status <= 201 && wishToggle2.status <= 201 && wishToggle1.data.saved !== wishToggle2.data.saved);

    const addCart = await api(baseUrl, '/cart', { method: 'POST', cookie: custCookie, body: { productId: pickleId, quantity: 2 } });
    check('Add to cart works', addCart.status === 201 && addCart.data.itemCount >= 2);

    const addrs = await api(baseUrl, '/addresses', { cookie: custCookie });
    check('Customer address loaded', addrs.status === 200 && addrs.data.addresses.length >= 1);

    const newOrder = await api(baseUrl, '/orders', {
      method: 'POST',
      cookie: custCookie,
      body: { addressId: addrs.data.addresses[0].id, paymentMethod: 'RAZORPAY' },
    });
    check('Order placement + Razorpay test order works', newOrder.status === 201 && Boolean(newOrder.data.order.id) && Boolean(newOrder.data.paymentOrder));

    const verifyPay = await api(baseUrl, '/orders/verify-payment', {
      method: 'POST',
      cookie: custCookie,
      body: {
        orderId: newOrder.data.order.id,
        razorpayOrderId: newOrder.data.paymentOrder.orderId,
        razorpayPaymentId: 'pay_test_e2e_001',
        razorpaySignature: 'simulated_sig',
      },
    });
    check('Payment verification marks order PAID', verifyPay.status === 200 && verifyPay.data.order.paymentStatus === 'PAID');

    const cancelOrd = await api(baseUrl, `/orders/${newOrder.data.order.id}/cancel`, {
      method: 'POST',
      cookie: custCookie,
      body: { reason: 'E2E test cancellation' },
    });
    check('Order cancellation + refund works', cancelOrd.status === 200 && cancelOrd.data.order.status === 'CANCELLED' && cancelOrd.data.order.paymentStatus === 'REFUNDED');

    const reviewRes = await api(baseUrl, '/reviews', {
      method: 'POST',
      cookie: custCookie,
      body: { productId: pickleId, rating: 5, comment: 'Updated E2E verified review.' },
    });
    check('Review upsert works', reviewRes.status === 201);

    console.log('\n--- 4. Seller Dashboard & Product CRUD ---');
    const sellerLogin = await api(baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'bhavani.handloom@hernestmarket.in', password: 'Seller@12345' },
    });
    check('Seller login succeeds', sellerLogin.status === 200 && Boolean(sellerLogin.cookie));
    const sellerCookie = sellerLogin.cookie;

    check('Seller forbidden from /admin/overview (403)', (await api(baseUrl, '/admin/overview', { cookie: sellerCookie })).status === 403);

    const sellerDash = await api(baseUrl, '/seller/dashboard', { cookie: sellerCookie });
    check('Seller dashboard KPIs & analytics return data', sellerDash.status === 200 && sellerDash.data.stats.totalProducts >= 1 && sellerDash.data.orderItems.length >= 1);

    const avail1 = await api(baseUrl, '/seller/availability', { method: 'POST', cookie: sellerCookie });
    const avail2 = await api(baseUrl, '/seller/availability', { method: 'POST', cookie: sellerCookie });
    check('Seller store availability toggles', avail1.status === 200 && avail1.data.isAcceptingOrders === false && avail2.data.isAcceptingOrders === true);

    const createFd = new FormData();
    createFd.append('name', 'E2E Test Handloom Dupatta');
    createFd.append('description', 'Handwoven pure cotton dupatta tested via automated API suite.');
    createFd.append('categoryId', cats.data.categories.find((c) => c.slug === 'sarees-clothing').id);
    createFd.append('price', '799');
    createFd.append('stockQuantity', '5');
    createFd.append('isAvailable', 'true');
    const createdProd = await api(baseUrl, '/seller/products', { method: 'POST', cookie: sellerCookie, body: createFd });
    check('Seller creates product', createdProd.status === 201 && createdProd.data.product.moderationStatus === 'PENDING');
    const testProdId = createdProd.data.product.id;

    const editFd = new FormData();
    editFd.append('price', '849');
    const editedProd = await api(baseUrl, `/seller/products/${testProdId}`, { method: 'PUT', cookie: sellerCookie, body: editFd });
    check('Seller edits own product', editedProd.status === 200 && editedProd.data.product.price === 849);

    const pendingItem = sellerDash.data.orderItems.find((oi) => oi.itemStatus === 'PENDING');
    if (pendingItem) {
      const acceptRes = await api(baseUrl, `/seller/order-items/${pendingItem.id}/status`, {
        method: 'PUT',
        cookie: sellerCookie,
        body: { status: 'ACCEPTED' },
      });
      check('Seller accepts incoming order item', acceptRes.status === 200 && acceptRes.data.status === 'ACCEPTED');
    }

    console.log('\n--- 5. New Seller Registration & Admin Approval Workflow ---');
    const regFd = new FormData();
    regFd.append('fullName', 'Swathi Devi');
    regFd.append('email', 'swathi.e2e@example.in');
    regFd.append('phone', '+919848999001');
    regFd.append('password', 'StrongPass@123');
    regFd.append('confirmPassword', 'StrongPass@123');
    regFd.append('businessName', 'Swathi Spice Pantry');
    regFd.append('businessCategory', 'Homemade Food');
    regFd.append('description', 'Traditional homemade spice powders and karam podis packed fresh daily.');
    regFd.append('addressLine', 'House 12-3, Main Road');
    regFd.append('publicArea', 'Patamata');
    regFd.append('city', 'Vijayawada');
    regFd.append('state', 'Andhra Pradesh');
    regFd.append('pinCode', '520010');
    regFd.append('womenOwnedConfirmed', 'true');
    const sellerReg = await api(baseUrl, '/auth/register-seller', { method: 'POST', body: regFd });
    check('New seller registration saved as PENDING', sellerReg.status === 201 && sellerReg.data.application.status === 'PENDING');

    const pendingSellerCookie = sellerReg.cookie;
    const blockedCreate = await api(baseUrl, '/seller/products', { method: 'POST', cookie: pendingSellerCookie, body: createFd });
    check('Pending seller blocked from publishing products (403)', blockedCreate.status === 403);

    const adminLogin = await api(baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'admin@hernestmarket.in', password: 'Admin@12345' },
    });
    check('Admin login succeeds', adminLogin.status === 200 && Boolean(adminLogin.cookie));
    const adminCookie = adminLogin.cookie;

    const ov = await api(baseUrl, '/admin/overview', { cookie: adminCookie });
    check('Admin overview returns live MongoDB KPIs', ov.status === 200 && ov.data.stats.pendingApplications >= 3 && ov.data.stats.totalRevenue > 0);

    const approveRes = await api(baseUrl, `/admin/seller-applications/${sellerReg.data.application.id}`, {
      method: 'PUT',
      cookie: adminCookie,
      body: { decision: 'APPROVED', feedback: 'Verified successfully' },
    });
    check('Admin approves new seller application', approveRes.status === 200 && approveRes.data.application.status === 'APPROVED');

    const modRes = await api(baseUrl, `/admin/products/${testProdId}/moderate`, {
      method: 'PUT',
      cookie: adminCookie,
      body: { status: 'APPROVED' },
    });
    check('Admin approves product moderation', modRes.status === 200 && modRes.data.product.moderationStatus === 'APPROVED');

    const delProd = await api(baseUrl, `/seller/products/${testProdId}`, { method: 'DELETE', cookie: sellerCookie });
    check('Seller deletes product', delProd.status === 200);

    const newCat = await api(baseUrl, '/admin/categories', {
      method: 'POST',
      cookie: adminCookie,
      body: { name: 'Organic Spices', description: 'Sun-dried homemade spice blends' },
    });
    check('Admin creates category', newCat.status === 201);
    const delCat = await api(baseUrl, `/admin/categories/${newCat.data.category.id}`, { method: 'DELETE', cookie: adminCookie });
    check('Admin deletes category', delCat.status === 200);

    const users = await api(baseUrl, '/admin/users?q=ananya', { cookie: adminCookie });
    check('Admin user search works', users.status === 200 && users.data.users.length === 1);
    const targetUserId = users.data.users[0].id;
    const toggle1 = await api(baseUrl, `/admin/users/${targetUserId}/toggle-status`, { method: 'PUT', cookie: adminCookie });
    const toggle2 = await api(baseUrl, `/admin/users/${targetUserId}/toggle-status`, { method: 'PUT', cookie: adminCookie });
    check('Admin activates/deactivates customer account', toggle1.data.user.isActive === false && toggle2.data.user.isActive === true);

    console.log(`\nALL ${passed} INTEGRATION TESTS PASSED AGAINST LIVE MONGODB!\n`);
  } finally {
    server.close();
    await disconnectDB();
  }
}

run().catch((err) => {
  console.error('\nTEST SUITE FAILED:', err);
  process.exit(1);
});
