const mongoose = require('mongoose');
const { Schema, applyBaseJSON } = require('./helpers');

const customRequestSchema = new Schema(
  {
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sellerId: { type: Schema.Types.ObjectId, ref: 'SellerProfile', required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    neededByDate: { type: Date, default: null },
    budgetEstimate: { type: Number, default: null },
    quotedAmount: { type: Number, default: null },
    sellerReply: { type: String, default: null },
    status: {
      type: String,
      enum: ['NEW', 'QUOTED', 'ACCEPTED', 'DECLINED'],
      default: 'NEW',
      index: true,
    },
  },
  { timestamps: true }
);

applyBaseJSON(customRequestSchema);

module.exports = mongoose.model('CustomRequest', customRequestSchema);
