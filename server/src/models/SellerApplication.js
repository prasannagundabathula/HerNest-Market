const mongoose = require('mongoose');
const { Schema, applyBaseJSON } = require('./helpers');

const sellerApplicationSchema = new Schema(
  {
    sellerProfileId: {
      type: Schema.Types.ObjectId,
      ref: 'SellerProfile',
      required: true,
      unique: true,
    },
    fullName: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true },
    businessName: { type: String, required: true },
    category: { type: String, required: true },
    description: { type: String, required: true },
    addressLine: { type: String, required: true },
    publicArea: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pinCode: { type: String, required: true },
    deliveryRadius: { type: String, default: 'Within 5 km (Local)' },
    idDocumentUrl: { type: String, default: null },
    sampleDocumentUrl: { type: String, default: null },
    sampleImages: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
      index: true,
    },
    adminFeedback: { type: String, default: null },
    reviewedById: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

applyBaseJSON(sellerApplicationSchema);

module.exports = mongoose.model('SellerApplication', sellerApplicationSchema);
