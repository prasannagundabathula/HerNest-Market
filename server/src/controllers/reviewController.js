const { z } = require('zod');
const { Review, Product, SellerProfile, Order } = require('../models');
const { sanitizeText } = require('../utils/sanitize');

async function createOrUpdateReview(req, res, next) {
  try {
    const schema = z.object({
      productId: z.string().min(1),
      rating: z.coerce.number().int().min(1).max(5),
      comment: z.string().min(5, 'Please write a short review (min 5 characters)').max(1000),
    });
    const parsed = schema.parse(req.body);

    const product = await Product.findById(parsed.productId);
    if (!product) return res.status(404).json({ error: 'Product not found.' });

    const purchase = await Order.findOne({
      customerId: req.user.id,
      status: { $nin: ['CANCELLED', 'REJECTED'] },
      'items.productId': product._id,
    }).lean();

    const review = await Review.findOneAndUpdate(
      { productId: product._id, userId: req.user.id },
      {
        $set: {
          rating: parsed.rating,
          comment: sanitizeText(parsed.comment),
          isVerifiedPurchase: Boolean(purchase),
        },
      },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
    ).populate('userId', 'fullName');

    // Recalculate product rating
    const prodAgg = await Review.aggregate([
      { $match: { productId: product._id } },
      { $group: { _id: '$productId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    await Product.updateOne(
      { _id: product._id },
      {
        $set: {
          ratingAvg: Number((prodAgg[0]?.avg || 0).toFixed(2)),
          ratingCount: prodAgg[0]?.count || 0,
        },
      }
    );

    // Recalculate seller rating across all seller products
    const sellerProducts = await Product.find({ sellerId: product.sellerId }).select('_id').lean();
    const sellerAgg = await Review.aggregate([
      { $match: { productId: { $in: sellerProducts.map((p) => p._id) } } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    await SellerProfile.updateOne(
      { _id: product.sellerId },
      {
        $set: {
          ratingAvg: Number((sellerAgg[0]?.avg || 0).toFixed(2)),
          ratingCount: sellerAgg[0]?.count || 0,
        },
      }
    );

    const rObj = review.toJSON();
    res.status(201).json({
      message: 'Review saved.',
      review: {
        ...rObj,
        user: review.userId && typeof review.userId === 'object'
          ? { id: review.userId._id.toString(), fullName: review.userId.fullName }
          : null,
      },
    });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid review.' });
    }
    next(err);
  }
}

module.exports = { createOrUpdateReview };
