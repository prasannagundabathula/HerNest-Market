const { z } = require('zod');
const { Product, Category, SellerProfile, Review, isValidObjectId } = require('../models');
const { uploadFile } = require('../config/cloudinary');
const { sanitizeText, slugify } = require('../utils/sanitize');
const { formatProduct, escapeRegex } = require('../utils/serialize');

const populateFields = [
  { path: 'categoryId', select: 'name slug' },
  {
    path: 'sellerId',
    select:
      'userId businessName slug publicArea city state deliveryRadius profileImageUrl isAcceptingOrders approvalStatus ratingAvg ratingCount',
  },
];

async function listProducts(req, res, next) {
  try {
    const {
      q,
      category,
      city,
      sellerId,
      minPrice,
      maxPrice,
      featured,
      inStock,
      sort = 'newest',
      page = '1',
      limit = '24',
    } = req.query;

    const approvedSellerFilter = { approvalStatus: 'APPROVED' };
    if (city && city !== 'all') {
      approvedSellerFilter.city = new RegExp(escapeRegex(sanitizeText(city)), 'i');
    }
    const approvedSellers = await SellerProfile.find(approvedSellerFilter).select('_id').lean();
    const approvedSellerIds = approvedSellers.map((s) => s._id);

    const filter = {
      moderationStatus: 'APPROVED',
      sellerId: { $in: approvedSellerIds },
    };

    if (sellerId && isValidObjectId(sellerId)) {
      const allowed = approvedSellerIds.some((id) => id.toString() === sellerId);
      filter.sellerId = allowed ? sellerId : null;
    }

    if (category && category !== 'all') {
      const catQuery = isValidObjectId(category)
        ? { $or: [{ slug: category }, { _id: category }] }
        : { slug: category };
      const catDoc = await Category.findOne(catQuery).select('_id').lean();
      if (!catDoc) {
        return res.json({
          products: [],
          pagination: { total: 0, page: 1, limit: 24, totalPages: 0 },
        });
      }
      filter.categoryId = catDoc._id;
    }

    if (q && typeof q === 'string' && q.trim()) {
      const rx = new RegExp(escapeRegex(sanitizeText(q)), 'i');
      const [matchCats, matchSellers] = await Promise.all([
        Category.find({ name: rx }).select('_id').lean(),
        SellerProfile.find({ businessName: rx, approvalStatus: 'APPROVED' }).select('_id').lean(),
      ]);
      filter.$or = [
        { name: rx },
        { description: rx },
        { categoryId: { $in: matchCats.map((c) => c._id) } },
        { sellerId: { $in: matchSellers.map((s) => s._id) } },
      ];
    }

    if (featured === 'true') {
      filter.isFeatured = true;
    }

    if (inStock === 'true') {
      filter.isAvailable = true;
      filter.stockQuantity = { $gt: 0 };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceRange = {};
      if (minPrice !== '' && minPrice !== undefined && !Number.isNaN(Number(minPrice))) {
        priceRange.$gte = Number(minPrice);
      }
      if (maxPrice !== '' && maxPrice !== undefined && !Number.isNaN(Number(maxPrice))) {
        priceRange.$lte = Number(maxPrice);
      }
      if (Object.keys(priceRange).length > 0) filter.price = priceRange;
    }

    let sortObj = { isFeatured: -1, createdAt: -1 };
    if (sort === 'price_asc') sortObj = { price: 1 };
    else if (sort === 'price_desc') sortObj = { price: -1 };
    else if (sort === 'rating') sortObj = { ratingAvg: -1, ratingCount: -1 };
    else if (sort === 'name') sortObj = { name: 1 };

    const take = Math.min(Math.max(parseInt(limit, 10) || 24, 1), 60);
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const skip = (pageNum - 1) * take;

    const [products, total] = await Promise.all([
      Product.find(filter).populate(populateFields).sort(sortObj).skip(skip).limit(take),
      Product.countDocuments(filter),
    ]);

    res.json({
      products: products.map(formatProduct),
      pagination: {
        total,
        page: pageNum,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getProductById(req, res, next) {
  try {
    const { idOrSlug } = req.params;
    const query = isValidObjectId(idOrSlug)
      ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug }] }
      : { slug: idOrSlug };

    const product = await Product.findOne(query).populate(populateFields);
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const reviews = await Review.find({ productId: product._id })
      .populate('userId', 'fullName avatarUrl')
      .sort({ createdAt: -1 });

    const serialized = formatProduct(product);
    serialized.reviews = reviews.map((r) => {
      const obj = r.toJSON();
      const userObj = r.userId && typeof r.userId === 'object' ? r.userId : null;
      return {
        ...obj,
        userId: userObj ? userObj._id.toString() : obj.userId,
        user: userObj
          ? {
              id: userObj._id.toString(),
              fullName: userObj.fullName,
              avatarUrl: userObj.avatarUrl,
            }
          : null,
      };
    });

    res.json({ product: serialized });
  } catch (err) {
    next(err);
  }
}

async function listMySellerProducts(req, res, next) {
  try {
    const sellerId = req.user.sellerProfile.id;
    const products = await Product.find({ sellerId })
      .populate(populateFields)
      .sort({ createdAt: -1 });
    res.json({ products: products.map(formatProduct) });
  } catch (err) {
    next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const schema = z.object({
      name: z.string().min(2, 'Product name is required').max(140),
      description: z.string().min(10, 'Description must be at least 10 characters').max(2000),
      categoryId: z.string().min(1, 'Category is required'),
      price: z.coerce.number().positive('Price must be greater than zero').max(1000000),
      stockQuantity: z.coerce.number().int().min(0, 'Stock cannot be negative').max(100000),
      unitLabel: z.string().max(50).optional(),
      isAvailable: z.union([z.boolean(), z.string()]).transform((v) => v === true || v === 'true').optional(),
      isMadeToOrder: z.union([z.boolean(), z.string()]).transform((v) => v === true || v === 'true').optional(),
      existingImageUrl: z.string().max(500).optional(),
    });

    const parsed = schema.parse(req.body);
    const sellerId = req.user.sellerProfile.id;

    if (!isValidObjectId(parsed.categoryId)) {
      return res.status(400).json({ error: 'Selected category does not exist.' });
    }
    const category = await Category.findById(parsed.categoryId);
    if (!category) {
      return res.status(400).json({ error: 'Selected category does not exist.' });
    }

    const uploadedUrls = [];
    if (Array.isArray(req.files) && req.files.length > 0) {
      for (const f of req.files.slice(0, 5)) {
        const up = await uploadFile(f, 'hernest-products');
        if (up?.url) uploadedUrls.push(up.url);
      }
    }
    if (uploadedUrls.length === 0 && parsed.existingImageUrl) {
      uploadedUrls.push(sanitizeText(parsed.existingImageUrl));
    }
    if (uploadedUrls.length === 0) {
      uploadedUrls.push('/assets/images/cat-homemade-food.png');
    }

    const name = sanitizeText(parsed.name);

    const product = await Product.create({
      sellerId,
      categoryId: parsed.categoryId,
      name,
      slug: slugify(name),
      description: sanitizeText(parsed.description),
      price: parsed.price,
      stockQuantity: parsed.stockQuantity,
      unitLabel: sanitizeText(parsed.unitLabel || '1 piece'),
      isAvailable: parsed.isAvailable ?? parsed.stockQuantity > 0,
      isMadeToOrder: parsed.isMadeToOrder ?? false,
      moderationStatus: 'PENDING',
      images: uploadedUrls.map((url, idx) => ({
        imageUrl: url,
        altText: name,
        isPrimary: idx === 0,
        sortOrder: idx,
      })),
    });

    const populated = await Product.findById(product._id).populate(populateFields);
    res.status(201).json({
      message: 'Product added and submitted for moderation review.',
      product: formatProduct(populated),
    });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid product data.' });
    }
    next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    const sellerId = req.user.sellerProfile.id;

    const existing = await Product.findById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    if (existing.sellerId.toString() !== sellerId && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'You can only edit your own products.' });
    }

    const schema = z.object({
      name: z.string().min(2).max(140).optional(),
      description: z.string().min(10).max(2000).optional(),
      categoryId: z.string().min(1).optional(),
      price: z.coerce.number().positive().max(1000000).optional(),
      stockQuantity: z.coerce.number().int().min(0).max(100000).optional(),
      unitLabel: z.string().max(50).optional(),
      isAvailable: z.union([z.boolean(), z.string()]).transform((v) => v === true || v === 'true').optional(),
      isMadeToOrder: z.union([z.boolean(), z.string()]).transform((v) => v === true || v === 'true').optional(),
    });
    const parsed = schema.parse(req.body);

    const newImages = [];
    if (Array.isArray(req.files) && req.files.length > 0) {
      for (const f of req.files.slice(0, 5)) {
        const up = await uploadFile(f, 'hernest-products');
        if (up?.url) newImages.push(up.url);
      }
    }

    if (parsed.name) existing.name = sanitizeText(parsed.name);
    if (parsed.description) existing.description = sanitizeText(parsed.description);
    if (parsed.categoryId && isValidObjectId(parsed.categoryId)) existing.categoryId = parsed.categoryId;
    if (parsed.price !== undefined) existing.price = parsed.price;
    if (parsed.stockQuantity !== undefined) existing.stockQuantity = parsed.stockQuantity;
    if (parsed.unitLabel !== undefined) existing.unitLabel = sanitizeText(parsed.unitLabel);
    if (parsed.isAvailable !== undefined) existing.isAvailable = parsed.isAvailable;
    if (parsed.isMadeToOrder !== undefined) existing.isMadeToOrder = parsed.isMadeToOrder;
    if (newImages.length > 0) {
      existing.images = newImages.map((url, idx) => ({
        imageUrl: url,
        altText: existing.name,
        isPrimary: idx === 0,
        sortOrder: idx,
      }));
    }

    await existing.save();
    const populated = await Product.findById(existing._id).populate(populateFields);

    res.json({
      message: 'Product updated successfully.',
      product: formatProduct(populated),
    });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid product update.' });
    }
    next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await Product.findById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    if (req.user.role !== 'ADMIN' && existing.sellerId.toString() !== req.user.sellerProfile?.id) {
      return res.status(403).json({ error: 'You can only delete your own products.' });
    }
    await Product.deleteOne({ _id: existing._id });
    res.json({ message: 'Product deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listProducts,
  getProductById,
  listMySellerProducts,
  createProduct,
  updateProduct,
  deleteProduct,
};
