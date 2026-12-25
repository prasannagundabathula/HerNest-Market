const { z } = require('zod');
const { Address } = require('../models');
const { sanitizeText, normalizePhone } = require('../utils/sanitize');

const addressSchema = z.object({
  label: z.string().min(1).max(40).default('Home'),
  recipientName: z.string().min(2).max(100),
  phone: z.string().regex(/^[+]?[\d\s-]{10,15}$/, 'Enter a valid mobile number'),
  line1: z.string().min(4).max(200),
  line2: z.string().max(200).optional(),
  area: z.string().min(2).max(120),
  city: z.string().min(2).max(80),
  state: z.string().min(2).max(80),
  pinCode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  isDefault: z.boolean().optional(),
});

async function listAddresses(req, res, next) {
  try {
    const addresses = await Address.find({ userId: req.user.id }).sort({ isDefault: -1, createdAt: -1 });
    res.json({ addresses: addresses.map((a) => a.toJSON()) });
  } catch (err) {
    next(err);
  }
}

async function createAddress(req, res, next) {
  try {
    const parsed = addressSchema.parse(req.body);
    const existingCount = await Address.countDocuments({ userId: req.user.id });
    const makeDefault = parsed.isDefault ?? existingCount === 0;

    if (makeDefault) {
      await Address.updateMany({ userId: req.user.id }, { $set: { isDefault: false } });
    }

    const address = await Address.create({
      userId: req.user.id,
      label: sanitizeText(parsed.label),
      recipientName: sanitizeText(parsed.recipientName),
      phone: normalizePhone(parsed.phone),
      line1: sanitizeText(parsed.line1),
      line2: parsed.line2 ? sanitizeText(parsed.line2) : null,
      area: sanitizeText(parsed.area),
      city: sanitizeText(parsed.city),
      state: sanitizeText(parsed.state),
      pinCode: sanitizeText(parsed.pinCode),
      isDefault: makeDefault,
    });

    res.status(201).json({ message: 'Address saved.', address: address.toJSON() });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid address.' });
    }
    next(err);
  }
}

async function updateAddress(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await Address.findOne({ _id: id, userId: req.user.id });
    if (!existing) return res.status(404).json({ error: 'Address not found.' });

    const parsed = addressSchema.partial().parse(req.body);
    if (parsed.isDefault) {
      await Address.updateMany({ userId: req.user.id }, { $set: { isDefault: false } });
    }

    if (parsed.label !== undefined) existing.label = sanitizeText(parsed.label);
    if (parsed.recipientName !== undefined) existing.recipientName = sanitizeText(parsed.recipientName);
    if (parsed.phone !== undefined) existing.phone = normalizePhone(parsed.phone);
    if (parsed.line1 !== undefined) existing.line1 = sanitizeText(parsed.line1);
    if (parsed.line2 !== undefined) existing.line2 = sanitizeText(parsed.line2) || null;
    if (parsed.area !== undefined) existing.area = sanitizeText(parsed.area);
    if (parsed.city !== undefined) existing.city = sanitizeText(parsed.city);
    if (parsed.state !== undefined) existing.state = sanitizeText(parsed.state);
    if (parsed.pinCode !== undefined) existing.pinCode = sanitizeText(parsed.pinCode);
    if (parsed.isDefault !== undefined) existing.isDefault = parsed.isDefault;

    await existing.save();
    res.json({ message: 'Address updated.', address: existing.toJSON() });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid address.' });
    }
    next(err);
  }
}

async function deleteAddress(req, res, next) {
  try {
    const { id } = req.params;
    await Address.deleteMany({ _id: id, userId: req.user.id });
    res.json({ message: 'Address removed.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { listAddresses, createAddress, updateAddress, deleteAddress };
