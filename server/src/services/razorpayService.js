const Razorpay = require('razorpay');
const crypto = require('crypto');
const env = require('../config/env');

const isConfigured = Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);

const client = isConfigured
  ? new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    })
  : null;

async function createRazorpayOrder({ amountInRupees, receipt, notes = {} }) {
  const amountPaise = Math.round(Number(amountInRupees) * 100);

  if (client) {
    const order = await client.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes,
    });
    return {
      mode: 'razorpay_test',
      keyId: env.RAZORPAY_KEY_ID,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    };
  }

  // Safe local test-mode fallback when Razorpay API credentials are not configured
  const mockOrderId = `order_dev_${crypto.randomBytes(6).toString('hex')}`;
  return {
    mode: 'simulated_test',
    keyId: 'test_mode_not_configured',
    orderId: mockOrderId,
    amount: amountPaise,
    currency: 'INR',
  };
}

function verifyRazorpaySignature({ orderId, paymentId, signature }) {
  if (!isConfigured) {
    // Allow simulated verification only for dev mock orders
    return typeof orderId === 'string' && orderId.startsWith('order_dev_');
  }
  const body = `${orderId}|${paymentId}`;
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');
  return expected === signature;
}

module.exports = { isConfigured, createRazorpayOrder, verifyRazorpaySignature };
