const { z } = require('zod');
const {
  SellerProfile,
  SellerApplication,
  Product,
  Order,
  CustomRequest,
  Review,
  isValidObjectId,
} = require('../models');
const { uploadFile } = require('../config/cloudinary');
const { sanitizeText } = require('../utils/sanitize');
const { formatProduct, escapeRegex } = require('../utils/serialize');

async function listPublicSellers(req, res, next) {
  try {
    const { city, category, q } = req.query;
    const filter = { approvalStatus: 'APPROVED' };

    if (city && city !== 'all') {
      filter.city = new RegExp(escapeRegex(sanitizeText(city)), 'i');
    }
    if (category && category !== 'all') {
      filter.businessCategory = new RegExp(escapeRegex(sanitizeText(category)), 'i');
    }
    if (q && q.trim()) {
      const rx = new RegExp(escapeRegex(sanitizeText(q)), 'i');
      filter.$or = [
        { businessName: rx },
        { publicArea: rx },
        { city: rx },
        { businessCategory: rx },
      ];
    }

    const sellers = await SellerProfile.find(filter)
      .populate('userId', 'fullName')
      .sort({ ratingAvg: -1, createdAt: -1 });

    const counts = await Product.aggregate([
      { $match: { moderationStatus: 'APPROVED', isAvailable: true } },
      { $group: { _id: '$sellerId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

    res.json({
      sellers: sellers.map((s) => {
        const obj = s.toJSON();
        const userDoc = s.userId && typeof s.userId === 'object' ? s.userId : null;
        return {
          id: obj.id,
          businessName: obj.businessName,
          slug: obj.slug,
          businessCategory: obj.businessCategory,
          description: obj.description,
          publicArea: obj.publicArea,
          city: obj.city,
          state: obj.state,
          deliveryRadius: obj.deliveryRadius,
          profileImageUrl: obj.profileImageUrl,
          isAcceptingOrders: obj.isAcceptingOrders,
          ratingAvg: obj.ratingAvg,
          ratingCount: obj.ratingCount,
          latitude: obj.latitude,
          longitude: obj.longitude,
          user: userDoc ? { fullName: userDoc.fullName } : null,
          _count: { products: countMap.get(obj.id) || 0 },
        };
      }),
    });
  } catch (err) {
    next(err);
  }
}

async function getPublicSellerBySlug(req, res, next) {
  try {
    const { slugOrId } = req.params;
    const query = isValidObjectId(slugOrId)
      ? { $or: [{ slug: slugOrId }, { _id: slugOrId }], approvalStatus: 'APPROVED' }
      : { slug: slugOrId, approvalStatus: 'APPROVED' };

    const seller = await SellerProfile.findOne(query).populate('userId', 'fullName');
    if (!seller) {
      return res.status(404).json({ error: 'Home Maker not found.' });
    }

    const products = await Product.find({
      sellerId: seller._id,
      moderationStatus: 'APPROVED',
    })
      .populate('categoryId', 'name slug')
      .sort({ createdAt: -1 });

    const obj = seller.toJSON();
    const userDoc = seller.userId && typeof seller.userId === 'object' ? seller.userId : null;

    res.json({
      seller: {
        id: obj.id,
        businessName: obj.businessName,
        slug: obj.slug,
        businessCategory: obj.businessCategory,
        description: obj.description,
        publicArea: obj.publicArea,
        city: obj.city,
        state: obj.state,
        deliveryRadius: obj.deliveryRadius,
        profileImageUrl: obj.profileImageUrl,
        isAcceptingOrders: obj.isAcceptingOrders,
        ratingAvg: obj.ratingAvg,
        ratingCount: obj.ratingCount,
        latitude: obj.latitude,
        longitude: obj.longitude,
        user: userDoc ? { fullName: userDoc.fullName } : null,
        products: products.map(formatProduct),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getSellerDashboard(req, res, next) {
  try {
    const sellerProfile = await SellerProfile.findOne({ userId: req.user.id });
    if (!sellerProfile) {
      return res.status(404).json({ error: 'Seller profile not found.' });
    }
    const application = await SellerApplication.findOne({ sellerProfileId: sellerProfile._id });
    const sellerId = sellerProfile._id;

    const [products, ordersWithSeller, customRequests] = await Promise.all([
      Product.find({ sellerId })
        .populate('categoryId', 'name slug')
        .sort({ createdAt: -1 }),
      Order.find({ 'items.sellerId': sellerId })
        .populate('customerId', 'fullName phone')
        .sort({ createdAt: -1 }),
      CustomRequest.find({ sellerId })
        .populate('customerId', 'fullName email')
        .sort({ createdAt: -1 }),
    ]);

    const productIds = products.map((p) => p._id);
    const reviews = await Review.find({ productId: { $in: productIds } })
      .populate('userId', 'fullName')
      .populate('productId', 'name')
      .sort({ createdAt: -1 })
      .limit(20);

    // Flatten seller-owned order items
    const orderItems = [];
    for (const order of ordersWithSeller) {
      const cust = order.customerId && typeof order.customerId === 'object' ? order.customerId : null;
      for (const item of order.items) {
        if (item.sellerId.toString() !== sellerId.toString()) continue;
        orderItems.push({
          ...item.toJSON(),
          orderId: order._id.toString(),
          sellerId: item.sellerId.toString(),
          productId: item.productId ? item.productId.toString() : null,
          unitPrice: Number(item.unitPrice),
          lineTotal: Number(item.lineTotal),
          order: {
            id: order._id.toString(),
            orderNumber: order.orderNumber,
            status: order.status,
            paymentStatus: order.paymentStatus,
            shippingSnapshot: order.shippingSnapshot,
            createdAt: order.createdAt,
            estimatedDispatch: order.estimatedDispatch,
            customer: cust ? { fullName: cust.fullName, phone: cust.phone } : null,
          },
        });
      }
    }

    const totalProducts = products.length;
    const totalOrders = new Set(orderItems.map((oi) => oi.orderId)).size;
    const pendingOrders = orderItems.filter((oi) =>
      ['PENDING', 'ACCEPTED', 'PROCESSING', 'READY'].includes(oi.itemStatus)
    ).length;
    const completedOrders = orderItems.filter((oi) => oi.itemStatus === 'DELIVERED').length;
    const validRevenueItems = orderItems.filter(
      (oi) => !['CANCELLED', 'REJECTED'].includes(oi.itemStatus)
    );
    const totalSales = validRevenueItems.reduce((acc, oi) => acc + Number(oi.lineTotal), 0);

    const monthlyMap = new Map();
    for (const oi of validRevenueItems) {
      const d = new Date(oi.order.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      const prev = monthlyMap.get(key) || { key, month: label, revenue: 0, orders: 0 };
      prev.revenue += Number(oi.lineTotal);
      prev.orders += 1;
      monthlyMap.set(key, prev);
    }

    const profileObj = sellerProfile.toJSON();
    profileObj.application = application ? application.toJSON() : null;

    res.json({
      sellerProfile: profileObj,
      stats: {
        totalProducts,
        totalOrders,
        pendingOrders,
        completedOrders,
        totalSales: Math.round(totalSales),
        customRequestsCount: customRequests.filter((r) => r.status === 'NEW').length,
      },
      salesByMonth: Array.from(monthlyMap.values()).sort((a, b) => a.key.localeCompare(b.key)),
      products: products.map(formatProduct),
      orderItems,
      customRequests: customRequests.map((r) => {
        const cust = r.customerId && typeof r.customerId === 'object' ? r.customerId : null;
        return {
          ...r.toJSON(),
          customer: cust
            ? { id: cust._id.toString(), fullName: cust.fullName, email: cust.email }
            : null,
          budgetEstimate: r.budgetEstimate ? Number(r.budgetEstimate) : null,
          quotedAmount: r.quotedAmount ? Number(r.quotedAmount) : null,
        };
      }),
      reviews: reviews.map((rev) => ({
        ...rev.toJSON(),
        user: rev.userId && typeof rev.userId === 'object' ? { fullName: rev.userId.fullName } : null,
        product:
          rev.productId && typeof rev.productId === 'object'
            ? { id: rev.productId._id.toString(), name: rev.productId.name }
            : null,
      })),
    });
  } catch (err) {
    next(err);
  }
}

async function updateSellerProfile(req, res, next) {
  try {
    const schema = z.object({
      businessName: z.string().min(2).max(120).optional(),
      businessCategory: z.string().min(2).max(160).optional(),
      description: z.string().min(10).max(1200).optional(),
      publicArea: z.string().min(2).max(120).optional(),
      city: z.string().min(2).max(80).optional(),
      state: z.string().min(2).max(80).optional(),
      pinCode: z.string().regex(/^\d{6}$/).optional(),
      deliveryRadius: z.string().max(80).optional(),
      isAcceptingOrders: z.boolean().optional(),
      fssaiNumber: z.string().max(40).optional(),
    });
    const parsed = schema.parse(req.body);

    const data = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v === undefined) continue;
      data[k] = typeof v === 'string' ? sanitizeText(v) : v;
    }

    if (req.file) {
      const up = await uploadFile(req.file, 'hernest-sellers');
      if (up?.url) data.profileImageUrl = up.url;
    }

    const updated = await SellerProfile.findOneAndUpdate({ userId: req.user.id }, data, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ error: 'Seller profile not found.' });

    res.json({ message: 'Store profile updated.', sellerProfile: updated.toJSON() });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid profile update.' });
    }
    next(err);
  }
}

async function toggleAvailability(req, res, next) {
  try {
    const current = await SellerProfile.findOne({ userId: req.user.id });
    if (!current) return res.status(404).json({ error: 'Seller profile not found.' });

    current.isAcceptingOrders = !current.isAcceptingOrders;
    await current.save();

    res.json({
      message: current.isAcceptingOrders
        ? 'Your store is now accepting orders.'
        : 'Orders are now paused for your store.',
      isAcceptingOrders: current.isAcceptingOrders,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listPublicSellers,
  getPublicSellerBySlug,
  getSellerDashboard,
  updateSellerProfile,
  toggleAvailability,
};
