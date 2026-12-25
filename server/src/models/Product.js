const mongoose = require('mongoose');
const { Schema, applyBaseJSON } = require('./helpers');

const productImageSchema = new Schema(
  {
    imageUrl: { type: String, required: true },
    altText: { type: String, required: true },
    isPrimary: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: false }
);
applyBaseJSON(productImageSchema);

const productSchema = new Schema(
  {
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: 'SellerProfile',
      required: true,
      index: true,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0, index: true },
    stockQuantity: { type: Number, default: 0, min: 0 },
    unitLabel: { type: String, default: '1 piece' },
    isAvailable: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false, index: true },
    isMadeToOrder: { type: Boolean, default: false },
    moderationStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'APPROVED',
    },
    moderationNote: { type: String, default: null },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    images: { type: [productImageSchema], default: [] },
  },
  { timestamps: true }
);

productSchema.index({ moderationStatus: 1, isAvailable: 1 });
applyBaseJSON(productSchema);

module.exports = mongoose.model('Product', productSchema);
