const { z } = require('zod');
const { CustomRequest, SellerProfile } = require('../models');
const { sanitizeText } = require('../utils/sanitize');
const { createNotification } = require('../services/notificationService');

async function createCustomRequest(req, res, next) {
  try {
    const schema = z.object({
      sellerId: z.string().min(1),
      title: z.string().min(3).max(140),
      description: z.string().min(10).max(1200),
      neededByDate: z.string().optional(),
      budgetEstimate: z.coerce.number().positive().optional(),
    });
    const parsed = schema.parse(req.body);

    const seller = await SellerProfile.findOne({ _id: parsed.sellerId, approvalStatus: 'APPROVED' });
    if (!seller) return res.status(404).json({ error: 'Home Maker not found.' });

    const request = await CustomRequest.create({
      customerId: req.user.id,
      sellerId: seller._id,
      title: sanitizeText(parsed.title),
      description: sanitizeText(parsed.description),
      neededByDate: parsed.neededByDate ? new Date(parsed.neededByDate) : null,
      budgetEstimate: parsed.budgetEstimate || null,
    });

    await createNotification({
      userId: seller.userId,
      title: 'New Custom Order Inquiry',
      message: `${req.user.fullName} requested: "${request.title}".`,
      type: 'CUSTOM_REQUEST',
      link: '/seller-dashboard',
    });

    res.status(201).json({ message: 'Custom request sent to Home Maker.', request: request.toJSON() });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid custom request.' });
    }
    next(err);
  }
}

async function listMyCustomRequests(req, res, next) {
  try {
    const requests = await CustomRequest.find({ customerId: req.user.id })
      .populate('sellerId', 'businessName publicArea city')
      .sort({ createdAt: -1 });

    res.json({
      requests: requests.map((r) => {
        const obj = r.toJSON();
        const s = r.sellerId && typeof r.sellerId === 'object' ? r.sellerId : null;
        return {
          ...obj,
          seller: s
            ? { id: s._id.toString(), businessName: s.businessName, publicArea: s.publicArea, city: s.city }
            : null,
          budgetEstimate: r.budgetEstimate ? Number(r.budgetEstimate) : null,
          quotedAmount: r.quotedAmount ? Number(r.quotedAmount) : null,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
}

async function respondCustomRequest(req, res, next) {
  try {
    const { id } = req.params;
    const schema = z.object({
      status: z.enum(['QUOTED', 'DECLINED']),
      quotedAmount: z.coerce.number().positive().optional(),
      sellerReply: z.string().min(3).max(600),
    });
    const parsed = schema.parse(req.body);
    const sellerId = req.user.sellerProfile.id;

    const existing = await CustomRequest.findOne({ _id: id, sellerId });
    if (!existing) return res.status(404).json({ error: 'Custom request not found.' });

    existing.status = parsed.status;
    existing.quotedAmount = parsed.status === 'QUOTED' ? parsed.quotedAmount || null : null;
    existing.sellerReply = sanitizeText(parsed.sellerReply);
    await existing.save();

    await createNotification({
      userId: existing.customerId,
      title: `Custom Request ${parsed.status === 'QUOTED' ? 'Quoted' : 'Updated'}`,
      message: `${req.user.sellerProfile.businessName} responded to "${existing.title}".`,
      type: 'CUSTOM_REQUEST',
      link: '/customer-dashboard?tab=orders',
    });

    res.json({ message: 'Response sent to customer.', request: existing.toJSON() });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid response.' });
    }
    next(err);
  }
}

module.exports = { createCustomRequest, listMyCustomRequests, respondCustomRequest };
