const mongoose = require('mongoose');
const { Schema, applyBaseJSON } = require('./helpers');

const customerProfileSchema = new Schema(
  {
    preferredCity: { type: String, default: null },
    preferredArea: { type: String, default: null },
    deliveryNotes: { type: String, default: null },
  },
  { _id: false }
);

const userSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['CUSTOMER', 'SELLER', 'ADMIN'],
      default: 'CUSTOMER',
      index: true,
    },
    isActive: { type: Boolean, default: true, index: true },
    avatarUrl: { type: String, default: null },
    customerProfile: { type: customerProfileSchema, default: undefined },
  },
  { timestamps: true }
);

applyBaseJSON(userSchema, { stripFields: ['passwordHash'] });

module.exports = mongoose.model('User', userSchema);
