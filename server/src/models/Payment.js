const mongoose = require('mongoose');
const { Schema, applyBaseJSON } = require('./helpers');

const paymentSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider: { type: String, default: 'RAZORPAY' },
    providerOrderId: { type: String, default: null },
    providerPaymentId: { type: String, default: null },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    status: {
      type: String,
      enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED'],
      default: 'PENDING',
      index: true,
    },
    method: { type: String, enum: ['RAZORPAY', 'COD'], default: 'RAZORPAY' },
    metaJson: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

applyBaseJSON(paymentSchema);

module.exports = mongoose.model('Payment', paymentSchema);
