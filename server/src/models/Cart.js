const mongoose = require('mongoose');
const { Schema, applyBaseJSON } = require('./helpers');

const cartItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1, max: 25, default: 1 },
    customNote: { type: String, default: null },
  },
  { timestamps: true }
);
applyBaseJSON(cartItemSchema);

const cartSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: { type: [cartItemSchema], default: [] },
  },
  { timestamps: true }
);

applyBaseJSON(cartSchema);

module.exports = mongoose.model('Cart', cartSchema);
