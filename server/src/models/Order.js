const mongoose = require('mongoose');
const { Schema, applyBaseJSON } = require('./helpers');

const ORDER_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'PROCESSING',
  'READY',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'REJECTED',
];

const orderItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', default: null },
    sellerId: { type: Schema.Types.ObjectId, ref: 'SellerProfile', required: true },
    productName: { type: String, required: true },
    productImage: { type: String, default: null },
    unitPrice: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true },
    itemStatus: { type: String, enum: ORDER_STATUSES, default: 'PENDING' },
    customNote: { type: String, default: null },
  },
  { timestamps: false }
);
applyBaseJSON(orderItemSchema);

const orderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    addressId: { type: Schema.Types.ObjectId, ref: 'Address', default: null },
    shippingSnapshot: { type: Schema.Types.Mixed, required: true },
    status: { type: String, enum: ORDER_STATUSES, default: 'PENDING', index: true },
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, default: 60 },
    totalAmount: { type: Number, required: true },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED'],
      default: 'PENDING',
      index: true,
    },
    paymentMethod: { type: String, enum: ['RAZORPAY', 'COD'], default: 'RAZORPAY' },
    customNotes: { type: String, default: null },
    cancellationReason: { type: String, default: null },
    estimatedDispatch: { type: String, default: null },
    items: { type: [orderItemSchema], default: [] },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ 'items.sellerId': 1 });
applyBaseJSON(orderSchema);

module.exports = mongoose.model('Order', orderSchema);
