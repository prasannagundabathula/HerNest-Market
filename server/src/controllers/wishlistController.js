const { WishlistItem, Product, isValidObjectId } = require('../models');
const { formatProduct } = require('../utils/serialize');

async function getWishlist(req, res, next) {
  try {
    const rows = await WishlistItem.find({ userId: req.user.id })
      .populate({
        path: 'productId',
        populate: [
          { path: 'sellerId', select: 'businessName publicArea city' },
          { path: 'categoryId', select: 'name slug' },
        ],
      })
      .sort({ createdAt: -1 });

    const items = [];
    for (const w of rows) {
      if (!w.productId || typeof w.productId !== 'object' || !w.productId.name) continue;
      const product = formatProduct(w.productId);
      items.push({
        id: w._id.toString(),
        userId: w.userId.toString(),
        productId: product.id,
        createdAt: w.createdAt,
        product,
      });
    }

    res.json({ items });
  } catch (err) {
    next(err);
  }
}

async function toggleWishlist(req, res, next) {
  try {
    const { productId } = req.body;
    if (!productId || !isValidObjectId(productId)) {
      return res.status(400).json({ error: 'Valid productId is required.' });
    }

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ error: 'Product not found.' });

    const existing = await WishlistItem.findOne({ userId: req.user.id, productId });
    if (existing) {
      await WishlistItem.deleteOne({ _id: existing._id });
      return res.json({ saved: false, message: 'Removed from wishlist.' });
    }

    await WishlistItem.create({ userId: req.user.id, productId });
    res.status(201).json({ saved: true, message: 'Saved to wishlist.' });
  } catch (err) {
    next(err);
  }
}

async function removeWishlistItem(req, res, next) {
  try {
    const { productId } = req.params;
    await WishlistItem.deleteMany({ userId: req.user.id, productId });
    res.json({ message: 'Removed from wishlist.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getWishlist, toggleWishlist, removeWishlistItem };
