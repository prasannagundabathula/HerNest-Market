const { z } = require('zod');
const { Order, Payment, Cart, Address, Product, SellerProfile, isValidObjectId } = require('../models');
const { sanitizeText, generateOrderNumber } = require('../utils/sanitize');
const { createNotification } = require('../services/notificationService');
const { createRazorpayOrder, verifyRazorpaySignature } = require('../services/razorpayService');
const { sendEmail } = require('../services/emailService');

const DELIVERY_FEE_FLAT = 60;
const FREE_DELIVERY_THRESHOLD = 1500;

const ALLOWED_SELLER_TRANSITIONS = {
  PENDING: ['ACCEPTED', 'REJECTED'],
  ACCEPTED: ['PROCESSING', 'READY', 'CANCELLED'],
  PROCESSING: ['READY', 'SHIPPED'],
  READY: ['SHIPPED', 'DELIVERED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
  REJECTED: [],
};

async function serializeOrder(orderDoc, paymentsMap = null) {
  const o = typeof orderDoc.toJSON === 'function' ? orderDoc.toJSON() : { ...orderDoc };
  const payments = paymentsMap
    ? paymentsMap.get(o.id) || []
    : (await Payment.find({ orderId: o.id }).sort({ createdAt: -1 })).map((p) => p.toJSON());

  const items = [];
  for (const item of orderDoc.items || []) {
    const obj = typeof item.toJSON === 'function' ? item.toJSON() : { ...item };
    const sellerDoc = item.sellerId && typeof item.sellerId === 'object' && item.sellerId.businessName ? item.sellerId : null;
    items.push({
      ...obj,
      id: item._id ? item._id.toString() : obj.id,
      productId: item.productId ? item.productId.toString() : null,
      sellerId: sellerDoc ? sellerDoc._id.toString() : item.sellerId?.toString(),
      unitPrice: Number(obj.unitPrice),
      lineTotal: Number(obj.lineTotal),
      seller: sellerDoc
        ? {
            id: sellerDoc._id.toString(),
            userId: sellerDoc.userId ? sellerDoc.userId.toString() : null,
            businessName: sellerDoc.businessName,
            publicArea: sellerDoc.publicArea,
            city: sellerDoc.city,
            slug: sellerDoc.slug,
          }
        : null,
    });
  }

  return {
    ...o,
    subtotal: Number(o.subtotal),
    deliveryFee: Number(o.deliveryFee),
    totalAmount: Number(o.totalAmount),
    items,
    payments: payments.map((p) => ({ ...p, amount: Number(p.amount) })),
  };
}

async function createOrder(req, res, next) {
  try {
    const schema = z.object({
      addressId: z.string().min(1, 'Select a delivery address'),
      paymentMethod: z.enum(['RAZORPAY', 'COD']).default('RAZORPAY'),
      customNotes: z.string().max(400).optional(),
    });
    const parsed = schema.parse(req.body);

    if (!isValidObjectId(parsed.addressId)) {
      return res.status(400).json({ error: 'Selected delivery address not found.' });
    }
    const address = await Address.findOne({ _id: parsed.addressId, userId: req.user.id });
    if (!address) {
      return res.status(400).json({ error: 'Selected delivery address not found.' });
    }

    const cart = await Cart.findOne({ userId: req.user.id });
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ error: 'Your shopping cart is empty.' });
    }

    const itemsWithProducts = [];
    for (const cartItem of cart.items) {
      const product = await Product.findById(cartItem.productId);
      if (!product || !product.isAvailable || product.moderationStatus !== 'APPROVED') {
        return res.status(400).json({
          error: `"${product?.name || 'Selected item'}" is currently unavailable.`,
        });
      }
      if (!product.isMadeToOrder && cartItem.quantity > product.stockQuantity) {
        return res.status(400).json({
          error: `Insufficient stock for "${product.name}". Only ${product.stockQuantity} left.`,
        });
      }
      const seller = await SellerProfile.findById(product.sellerId).select('userId businessName publicArea city slug');
      itemsWithProducts.push({ cartItem, product, seller });
    }

    const subtotal = itemsWithProducts.reduce(
      (sum, entry) => sum + Number(entry.product.price) * entry.cartItem.quantity,
      0
    );
    const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE_FLAT;
    const totalAmount = subtotal + deliveryFee;
    const orderNumber = generateOrderNumber();

    const shippingSnapshot = {
      label: address.label,
      recipientName: address.recipientName,
      phone: address.phone,
      line1: address.line1,
      line2: address.line2,
      area: address.area,
      city: address.city,
      state: address.state,
      pinCode: address.pinCode,
    };

    let paymentOrder = null;
    if (parsed.paymentMethod === 'RAZORPAY') {
      paymentOrder = await createRazorpayOrder({
        amountInRupees: totalAmount,
        receipt: orderNumber,
        notes: { customerId: req.user.id },
      });
    }

    const created = await Order.create({
      orderNumber,
      customerId: req.user.id,
      addressId: address._id,
      shippingSnapshot,
      status: 'PENDING',
      subtotal,
      deliveryFee,
      totalAmount,
      paymentStatus: 'PENDING',
      paymentMethod: parsed.paymentMethod,
      customNotes: parsed.customNotes ? sanitizeText(parsed.customNotes) : null,
      estimatedDispatch: 'Within 24-48 hours',
      items: itemsWithProducts.map(({ cartItem, product }) => ({
        productId: product._id,
        sellerId: product.sellerId,
        productName: product.name,
        productImage: product.images?.[0]?.imageUrl || null,
        unitPrice: Number(product.price),
        quantity: cartItem.quantity,
        lineTotal: Number(product.price) * cartItem.quantity,
        itemStatus: 'PENDING',
        customNote: cartItem.customNote,
      })),
    });

    const paymentDoc = await Payment.create({
      orderId: created._id,
      userId: req.user.id,
      provider: parsed.paymentMethod === 'RAZORPAY' ? 'RAZORPAY' : 'COD',
      providerOrderId: paymentOrder?.orderId || null,
      amount: totalAmount,
      currency: 'INR',
      status: 'PENDING',
      method: parsed.paymentMethod,
      metaJson: paymentOrder ? { mode: paymentOrder.mode } : { mode: 'cash_on_delivery' },
    });

    for (const { cartItem, product } of itemsWithProducts) {
      if (!product.isMadeToOrder) {
        await Product.updateOne(
          { _id: product._id },
          { $inc: { stockQuantity: -cartItem.quantity } }
        );
      }
    }

    cart.items = [];
    await cart.save();

    await createNotification({
      userId: req.user.id,
      title: `Order ${created.orderNumber} Placed`,
      message: `Your order of ₹${Number(created.totalAmount).toLocaleString('en-IN')} has been placed successfully.`,
      type: 'ORDER',
      link: '/customer-dashboard?tab=orders',
    });

    const notifiedSellers = new Set();
    for (const { product, cartItem, seller } of itemsWithProducts) {
      if (!seller?.userId) continue;
      const uid = seller.userId.toString();
      if (notifiedSellers.has(uid)) continue;
      notifiedSellers.add(uid);
      await createNotification({
        userId: seller.userId,
        title: `New Incoming Order ${created.orderNumber}`,
        message: `${req.user.fullName} ordered ${product.name} (Qty ${cartItem.quantity}). Please review and accept.`,
        type: 'ORDER',
        link: '/seller-dashboard',
      });
    }

    await sendEmail({
      to: req.user.email,
      subject: `HerNest Market — Order Confirmation ${created.orderNumber}`,
      text: `Thank you for supporting women entrepreneurs! Order ${created.orderNumber} total: ₹${totalAmount}.`,
    });

    const pMap = new Map([[created._id.toString(), [paymentDoc.toJSON()]]]);
    res.status(201).json({
      message: 'Order placed successfully.',
      order: await serializeOrder(created, pMap),
      paymentOrder,
    });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid checkout details.' });
    }
    next(err);
  }
}

async function verifyPayment(req, res, next) {
  try {
    const schema = z.object({
      orderId: z.string().min(1),
      razorpayOrderId: z.string().min(1),
      razorpayPaymentId: z.string().min(1),
      razorpaySignature: z.string().optional().default('simulated_sig'),
    });
    const parsed = schema.parse(req.body);

    const order = await Order.findOne({ _id: parsed.orderId, customerId: req.user.id });
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    const valid = verifyRazorpaySignature({
      orderId: parsed.razorpayOrderId,
      paymentId: parsed.razorpayPaymentId,
      signature: parsed.razorpaySignature,
    });

    if (!valid) {
      await Payment.updateMany({ orderId: order._id }, { $set: { status: 'FAILED' } });
      return res.status(400).json({ error: 'Payment signature verification failed.' });
    }

    await Payment.updateMany(
      { orderId: order._id },
      {
        $set: {
          status: 'PAID',
          providerOrderId: parsed.razorpayOrderId,
          providerPaymentId: parsed.razorpayPaymentId,
        },
      }
    );
    order.paymentStatus = 'PAID';
    await order.save();

    await createNotification({
      userId: req.user.id,
      title: `Payment Confirmed (${order.orderNumber})`,
      message: `₹${Number(order.totalAmount).toLocaleString('en-IN')} received via Razorpay test mode.`,
      type: 'PAYMENT',
      link: '/customer-dashboard?tab=payments',
    });

    res.json({
      message: 'Payment verified and recorded.',
      order: await serializeOrder(order),
    });
  } catch (err) {
    next(err);
  }
}

async function listMyOrders(req, res, next) {
  try {
    const orders = await Order.find({ customerId: req.user.id })
      .populate('items.sellerId', 'businessName publicArea city slug userId')
      .sort({ createdAt: -1 });

    const orderIds = orders.map((o) => o._id);
    const payments = await Payment.find({ orderId: { $in: orderIds } }).sort({ createdAt: -1 });
    const pMap = new Map();
    for (const p of payments) {
      const key = p.orderId.toString();
      if (!pMap.has(key)) pMap.set(key, []);
      pMap.get(key).push(p.toJSON());
    }

    const serialized = await Promise.all(orders.map((o) => serializeOrder(o, pMap)));
    res.json({ orders: serialized });
  } catch (err) {
    next(err);
  }
}

async function getMyPayments(req, res, next) {
  try {
    const payments = await Payment.find({ userId: req.user.id })
      .populate('orderId', 'orderNumber status createdAt')
      .sort({ createdAt: -1 });

    res.json({
      payments: payments.map((p) => {
        const obj = p.toJSON();
        const ord = p.orderId && typeof p.orderId === 'object' ? p.orderId : null;
        return {
          ...obj,
          amount: Number(obj.amount),
          orderId: ord ? ord._id.toString() : obj.orderId,
          order: ord
            ? {
                orderNumber: ord.orderNumber,
                status: ord.status,
                createdAt: ord.createdAt,
              }
            : null,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
}

async function cancelMyOrder(req, res, next) {
  try {
    const { id } = req.params;
    const reason = sanitizeText(req.body?.reason || 'Cancelled by customer');

    const order = await Order.findOne({ _id: id, customerId: req.user.id });
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    if (!['PENDING', 'ACCEPTED'].includes(order.status)) {
      return res.status(400).json({
        error: `Orders in "${order.status}" stage can no longer be cancelled.`,
      });
    }

    const wasPaid = order.paymentStatus === 'PAID';
    order.status = 'CANCELLED';
    order.cancellationReason = reason;
    order.paymentStatus = wasPaid ? 'REFUNDED' : 'PENDING';
    for (const item of order.items) {
      item.itemStatus = 'CANCELLED';
    }
    await order.save();

    for (const item of order.items) {
      if (item.productId) {
        const prod = await Product.findById(item.productId);
        if (prod && !prod.isMadeToOrder) {
          await Product.updateOne({ _id: prod._id }, { $inc: { stockQuantity: item.quantity } });
        }
      }
    }

    if (wasPaid) {
      await Payment.updateMany({ orderId: order._id }, { $set: { status: 'REFUNDED' } });
    }

    await createNotification({
      userId: req.user.id,
      title: `Order ${order.orderNumber} Cancelled`,
      message: wasPaid
        ? 'Your order has been cancelled and a refund has been initiated.'
        : 'Your order has been cancelled.',
      type: 'ORDER',
      link: '/customer-dashboard?tab=orders',
    });

    res.json({
      message: 'Order cancelled successfully.',
      order: await serializeOrder(order),
    });
  } catch (err) {
    next(err);
  }
}

async function updateOrderItemStatusBySeller(req, res, next) {
  try {
    const { orderItemId } = req.params;
    const schema = z.object({
      status: z.enum(['ACCEPTED', 'REJECTED', 'PROCESSING', 'READY', 'SHIPPED', 'DELIVERED']),
    });
    const { status } = schema.parse(req.body);
    const sellerId = req.user.sellerProfile.id;

    const order = await Order.findOne({ 'items._id': orderItemId });
    if (!order) {
      return res.status(404).json({ error: 'Order item not found.' });
    }
    const item = order.items.id(orderItemId);
    if (!item || item.sellerId.toString() !== sellerId) {
      return res.status(403).json({ error: 'Order item not found for your store.' });
    }

    const allowed = ALLOWED_SELLER_TRANSITIONS[item.itemStatus] || [];
    if (!allowed.includes(status)) {
      return res.status(400).json({
        error: `Cannot transition order item from ${item.itemStatus} to ${status}.`,
      });
    }

    item.itemStatus = status;

    const statuses = order.items.map((i) => i.itemStatus);
    if (statuses.every((s) => s === 'DELIVERED')) order.status = 'DELIVERED';
    else if (statuses.every((s) => s === 'REJECTED')) order.status = 'REJECTED';
    else if (statuses.some((s) => s === 'SHIPPED')) order.status = 'SHIPPED';
    else if (statuses.some((s) => s === 'READY')) order.status = 'READY';
    else if (statuses.some((s) => s === 'PROCESSING')) order.status = 'PROCESSING';
    else if (statuses.some((s) => s === 'ACCEPTED')) order.status = 'ACCEPTED';

    if (order.status === 'DELIVERED' && order.paymentMethod === 'COD') {
      order.paymentStatus = 'PAID';
      await Payment.updateMany({ orderId: order._id }, { $set: { status: 'PAID' } });
    }

    await order.save();

    await createNotification({
      userId: order.customerId,
      title: `Order ${order.orderNumber} Updated`,
      message: `${item.productName} is now marked as ${status}.`,
      type: 'ORDER',
      link: '/customer-dashboard?tab=orders',
    });

    res.json({ message: `Order item marked as ${status}.`, status });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid status.' });
    }
    next(err);
  }
}

module.exports = {
  createOrder,
  verifyPayment,
  listMyOrders,
  getMyPayments,
  cancelMyOrder,
  updateOrderItemStatusBySeller,
};
