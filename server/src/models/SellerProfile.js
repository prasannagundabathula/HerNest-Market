const mongoose = require('mongoose');
const { Schema, applyBaseJSON } = require('./helpers');

const sellerProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    businessName: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    businessCategory: { type: String, required: true, trim: true, index: true },
    description: { type: String, required: true },
    addressLine: { type: String, required: true },
    publicArea: { type: String, required: true },
    city: { type: String, required: true, index: true },
    state: { type: String, required: true },
    pinCode: { type: String, required: true },
    deliveryRadius: { type: String, default: 'Within 5 km (Local)' },
    profileImageUrl: { type: String, default: null },
    fssaiNumber: { type: String, default: null },
    womenOwnedConfirmed: { type: Boolean, default: true },
    isAcceptingOrders: { type: Boolean, default: true },
    approvalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
      index: true,
    },
    rejectionFeedback: { type: String, default: null },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
  },
  { timestamps: true }
);

applyBaseJSON(sellerProfileSchema);

module.exports = mongoose.model('SellerProfile', sellerProfileSchema);
