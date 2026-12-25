const { z } = require('zod');
const {
  User,
  SellerProfile,
  SellerApplication,
  Product,
  Order,
  Payment,
} = require('../models');
const { sanitizeText } = require('../utils/sanitize');
const { formatProduct, formatUser, escapeRegex } = require('../utils/serialize');
const { createNotification } = require('../services/notificationService');
const { sendEmail } = require('../services/emailService');

async function getAdminOverview(_req, res, next) {
  try {
    const [
      totalCustomers,
      totalSellers,
      pendingApplications,
      approvedSellers,
      rejectedSellers,
      totalProducts,
      pendingProducts,
      totalOrders,
      ordersForRevenue,
      recentOrders,
    ] = await Promise.all([
      User.countDocuments({ role: 'CUSTOMER' }),
      SellerProfile.countDocuments(),
      SellerApplication.countDocuments({ status: 'PENDING' }),
      SellerProfile.countDocuments({ approvalStatus: 'APPROVED' }),
      SellerProfile.countDocuments({ approvalStatus: 'REJECTED' }),
      Product.countDocuments(),
      Product.countDocuments({ moderationStatus: 'PENDING' }),
      Order.countDocuments(),
      Order.find({ status: { $nin: ['CANCELLED', 'REJECTED'] } })
        .select('totalAmount createdAt paymentStatus')
        .lean(),
      Order.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('customerId', 'fullName email'),
    ]);

    const totalRevenue = ordersForRevenue.reduce((sum, o) => sum + Number(o.totalAmount), 0);

    const monthlyMap = new Map();
    for (const o of ordersForRevenue) {
      const d = new Date(o.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      const prev = monthlyMap.get(key) || { key, month: label, revenue: 0, orders: 0 };
      prev.revenue += Number(o.totalAmount);
      prev.orders += 1;
      monthlyMap.set(key, prev);
    }

    res.json({
      stats: {
        totalCustomers,
        totalSellers,
        pendingApplications,
        approvedSellers,
        rejectedSellers,
        totalProducts,
        pendingProducts,
        totalOrders,
        totalRevenue: Math.round(totalRevenue),
      },
      revenueByMonth: Array.from(monthlyMap.values()).sort((a, b) => a.key.localeCompare(b.key)),
      recentOrders: recentOrders.map((o) => {
        const obj = o.toJSON();
        const cust = o.customerId && typeof o.customerId === 'object' ? o.customerId : null;
        return {
          ...obj,
          totalAmount: Number(obj.totalAmount),
          customer: cust ? { fullName: cust.fullName, email: cust.email } : null,
          items: (obj.items || []).map((i) => ({ ...i, lineTotal: Number(i.lineTotal) })),
        };
      }),
    });
  } catch (err) {
    next(err);
  }
}

async function listSellerApplications(req, res, next) {
  try {
    const { status } = req.query;
    const filter = status && status !== 'ALL' ? { status } : {};

    const applications = await SellerApplication.find(filter)
      .populate('sellerProfileId', 'slug profileImageUrl approvalStatus fssaiNumber userId')
      .populate('reviewedById', 'fullName')
      .sort({ createdAt: -1 });

    // Sort PENDING to the top
    const rank = { PENDING: 0, APPROVED: 1, REJECTED: 2 };
    applications.sort((a, b) => (rank[a.status] ?? 9) - (rank[b.status] ?? 9));

    res.json({
      applications: applications.map((app) => {
        const obj = app.toJSON();
        const sp = app.sellerProfileId && typeof app.sellerProfileId === 'object' ? app.sellerProfileId : null;
        const rev = app.reviewedById && typeof app.reviewedById === 'object' ? app.reviewedById : null;
        return {
          ...obj,
          sellerProfileId: sp ? sp._id.toString() : obj.sellerProfileId,
          sellerProfile: sp
            ? {
                id: sp._id.toString(),
                userId: sp.userId ? sp.userId.toString() : null,
                slug: sp.slug,
                profileImageUrl: sp.profileImageUrl,
                approvalStatus: sp.approvalStatus,
                fssaiNumber: sp.fssaiNumber,
              }
            : null,
          reviewedBy: rev ? { fullName: rev.fullName } : null,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
}

async function reviewSellerApplication(req, res, next) {
  try {
    const { id } = req.params;
    const schema = z.object({
      decision: z.enum(['APPROVED', 'REJECTED']),
      feedback: z.string().max(600).optional(),
    });
    const { decision, feedback } = schema.parse(req.body);
    const cleanFeedback = sanitizeText(feedback || '');

    const application = await SellerApplication.findById(id).populate('sellerProfileId');
    if (!application) {
      return res.status(404).json({ error: 'Seller application not found.' });
    }

    application.status = decision;
    application.adminFeedback = cleanFeedback || null;
    application.reviewedById = req.user.id;
    application.reviewedAt = new Date();
    await application.save();

    const sellerProfile = await SellerProfile.findByIdAndUpdate(
      application.sellerProfileId._id || application.sellerProfileId,
      {
        $set: {
          approvalStatus: decision,
          rejectionFeedback:
            decision === 'REJECTED' ? cleanFeedback || 'Please contact support for details.' : null,
        },
      },
      { returnDocument: 'after' }
    );

    if (sellerProfile?.userId) {
      await createNotification({
        userId: sellerProfile.userId,
        title:
          decision === 'APPROVED'
            ? 'Your Home Business Is Approved'
            : 'Seller Application Update',
        message:
          decision === 'APPROVED'
            ? `Congratulations! "${application.businessName}" is now live on HerNest Market. Start adding your products!`
            : `Your application for "${application.businessName}" was not approved. Feedback: ${cleanFeedback || 'Incomplete details.'}`,
        type: 'SELLER_APPROVAL',
        link: '/seller-dashboard',
      });
    }

    await sendEmail({
      to: application.email,
      subject:
        decision === 'APPROVED'
          ? 'Welcome to HerNest Market — Seller Approved'
          : 'HerNest Market — Seller Application Update',
      text:
        decision === 'APPROVED'
          ? `Your storefront ${application.businessName} is now approved.`
          : `Status: REJECTED. Feedback: ${cleanFeedback || 'Please review and re-apply.'}`,
    });

    res.json({
      message:
        decision === 'APPROVED'
          ? `Seller "${application.businessName}" approved.`
          : `Seller "${application.businessName}" rejected.`,
      application: application.toJSON(),
    });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid decision.' });
    }
    next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const { q, role } = req.query;
    const filter = {};
    if (role && role !== 'ALL') filter.role = role;
    if (q && q.trim()) {
      const rx = new RegExp(escapeRegex(sanitizeText(q)), 'i');
      filter.$or = [{ fullName: rx }, { email: rx }, { phone: rx }];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    const userIds = users.map((u) => u._id);

    const [sellerProfiles, orderCounts] = await Promise.all([
      SellerProfile.find({ userId: { $in: userIds } })
        .select('userId businessName city businessCategory approvalStatus isAcceptingOrders')
        .lean(),
      Order.aggregate([
        { $match: { customerId: { $in: userIds } } },
        { $group: { _id: '$customerId', count: { $sum: 1 } } },
      ]),
    ]);

    const spMap = new Map(sellerProfiles.map((sp) => [sp.userId.toString(), sp]));
    const ordMap = new Map(orderCounts.map((o) => [o._id.toString(), o.count]));

    res.json({
      users: users.map((u) => {
        const sp = spMap.get(u._id.toString());
        const formatted = formatUser(u);
        if (sp) {
          formatted.sellerProfile = {
            id: sp._id.toString(),
            businessName: sp.businessName,
            city: sp.city,
            businessCategory: sp.businessCategory,
            approvalStatus: sp.approvalStatus,
            isAcceptingOrders: sp.isAcceptingOrders,
          };
        }
        formatted._count = { orders: ordMap.get(u._id.toString()) || 0 };
        return formatted;
      }),
    });
  } catch (err) {
    next(err);
  }
}

async function toggleUserStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (id === req.user.id) {
      return res.status(400).json({ error: 'You cannot deactivate your own admin account.' });
    }
    const target = await User.findById(id);
    if (!target) return res.status(404).json({ error: 'User not found.' });

    target.isActive = !target.isActive;
    await target.save();

    res.json({
      message: target.isActive ? 'User account activated.' : 'User account deactivated.',
      user: formatUser(target),
    });
  } catch (err) {
    next(err);
  }
}

async function listAllProductsAdmin(req, res, next) {
  try {
    const { status, q } = req.query;
    const filter = {};
    if (status && status !== 'ALL') filter.moderationStatus = status;
    if (q && q.trim()) {
      const rx = new RegExp(escapeRegex(sanitizeText(q)), 'i');
      const sellers = await SellerProfile.find({ businessName: rx }).select('_id').lean();
      filter.$or = [{ name: rx }, { sellerId: { $in: sellers.map((s) => s._id) } }];
    }

    const products = await Product.find(filter)
      .populate('categoryId', 'name slug')
      .populate('sellerId', 'businessName city userId slug')
      .sort({ createdAt: -1 });

    const rank = { PENDING: 0, APPROVED: 1, REJECTED: 2 };
    products.sort((a, b) => (rank[a.moderationStatus] ?? 9) - (rank[b.moderationStatus] ?? 9));

    res.json({ products: products.map(formatProduct) });
  } catch (err) {
    next(err);
  }
}

async function moderateProduct(req, res, next) {
  try {
    const { id } = req.params;
    const schema = z.object({
      status: z.enum(['APPROVED', 'REJECTED', 'PENDING']),
      note: z.string().max(400).optional(),
    });
    const parsed = schema.parse(req.body);

    const product = await Product.findByIdAndUpdate(
      id,
      {
        $set: {
          moderationStatus: parsed.status,
          moderationNote: parsed.note ? sanitizeText(parsed.note) : null,
        },
      },
      { returnDocument: 'after' }
    ).populate('sellerId', 'userId businessName');

    if (!product) return res.status(404).json({ error: 'Product not found.' });

    const sellerDoc = product.sellerId && typeof product.sellerId === 'object' ? product.sellerId : null;
    if (sellerDoc?.userId) {
      await createNotification({
        userId: sellerDoc.userId,
        title: `Product ${parsed.status === 'APPROVED' ? 'Published' : 'Moderation Update'}`,
        message: `"${product.name}" is now ${parsed.status}. ${parsed.note ? sanitizeText(parsed.note) : ''}`.trim(),
        type: 'PRODUCT_MODERATION',
        link: '/seller-dashboard',
      });
    }

    res.json({
      message: `Product marked as ${parsed.status}.`,
      product: formatProduct(product),
    });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid moderation status.' });
    }
    next(err);
  }
}

async function listAllOrdersAdmin(req, res, next) {
  try {
    const { status } = req.query;
    const filter = status && status !== 'ALL' ? { status } : {};

    const orders = await Order.find(filter)
      .populate('customerId', 'fullName email phone')
      .populate('items.sellerId', 'businessName city')
      .sort({ createdAt: -1 });

    const orderIds = orders.map((o) => o._id);
    const payments = await Payment.find({ orderId: { $in: orderIds } }).sort({ createdAt: -1 });
    const pMap = new Map();
    for (const p of payments) {
      const key = p.orderId.toString();
      if (!pMap.has(key)) pMap.set(key, []);
      pMap.get(key).push(p.toJSON());
    }

    res.json({
      orders: orders.map((o) => {
        const obj = o.toJSON();
        const cust = o.customerId && typeof o.customerId === 'object' ? o.customerId : null;
        return {
          ...obj,
          subtotal: Number(obj.subtotal),
          deliveryFee: Number(obj.deliveryFee),
          totalAmount: Number(obj.totalAmount),
          customer: cust
            ? {
                id: cust._id.toString(),
                fullName: cust.fullName,
                email: cust.email,
                phone: cust.phone,
              }
            : null,
          items: (o.items || []).map((i) => ({
            ...i.toJSON(),
            unitPrice: Number(i.unitPrice),
            lineTotal: Number(i.lineTotal),
            seller:
              i.sellerId && typeof i.sellerId === 'object'
                ? { businessName: i.sellerId.businessName, city: i.sellerId.city }
                : null,
          })),
          payments: (pMap.get(obj.id) || []).map((p) => ({ ...p, amount: Number(p.amount) })),
        };
      }),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAdminOverview,
  listSellerApplications,
  reviewSellerApplication,
  listUsers,
  toggleUserStatus,
  listAllProductsAdmin,
  moderateProduct,
  listAllOrdersAdmin,
};
