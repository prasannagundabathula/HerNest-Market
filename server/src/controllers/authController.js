const bcrypt = require('bcryptjs');
const { z } = require('zod');
const { User, SellerProfile, SellerApplication, Cart } = require('../models');
const { uploadFile } = require('../config/cloudinary');
const { setAuthCookie, clearAuthCookie, signToken, loadFullUser } = require('../middleware/auth');
const { sanitizeText, slugify, normalizePhone } = require('../utils/sanitize');
const { formatUser } = require('../utils/serialize');
const { createNotification, notifyAdmins } = require('../services/notificationService');
const { sendEmail } = require('../services/emailService');

const phoneRegex = /^[+]?[\d\s-]{10,15}$/;
const pinRegex = /^\d{6}$/;

const registerCustomerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required').max(100),
    email: z.string().email('Enter a valid email address'),
    phone: z.string().regex(phoneRegex, 'Enter a valid 10-digit mobile number'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
    preferredCity: z.string().max(80).optional(),
    preferredArea: z.string().max(120).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

async function registerCustomer(req, res, next) {
  try {
    const parsed = registerCustomerSchema.parse(req.body);
    const email = sanitizeText(parsed.email).toLowerCase();
    const phone = normalizePhone(parsed.phone);
    const fullName = sanitizeText(parsed.fullName);

    const existing = await User.findOne({ $or: [{ email }, { phone }] }).lean();
    if (existing) {
      return res.status(409).json({
        error:
          existing.email === email
            ? 'An account with this email already exists.'
            : 'An account with this mobile number already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);

    const user = await User.create({
      fullName,
      email,
      phone,
      passwordHash,
      role: 'CUSTOMER',
      customerProfile: {
        preferredCity: sanitizeText(parsed.preferredCity || '') || null,
        preferredArea: sanitizeText(parsed.preferredArea || '') || null,
      },
    });

    await Cart.create({ userId: user._id, items: [] });

    await createNotification({
      userId: user._id,
      title: 'Welcome to HerNest Market',
      message: 'Explore authentic homemade delicacies and handcrafted goods from verified women entrepreneurs.',
      type: 'WELCOME',
      link: '/products',
    });

    const token = signToken({ sub: user._id.toString(), role: user.role });
    setAuthCookie(res, token);

    res.status(201).json({
      message: 'Customer account created successfully.',
      user: formatUser(user),
    });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({
        error: err.errors[0]?.message || 'Validation failed.',
        details: err.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      });
    }
    next(err);
  }
}

async function registerSeller(req, res, next) {
  try {
    const schema = z
      .object({
        fullName: z.string().min(2, 'Full name is required').max(100),
        email: z.string().email('Enter a valid email address'),
        phone: z.string().regex(phoneRegex, 'Enter a valid 10-digit mobile number'),
        password: z.string().min(8, 'Password must be at least 8 characters'),
        confirmPassword: z.string(),
        businessName: z.string().min(2, 'Business name is required').max(120),
        businessCategory: z.string().min(2, 'Select at least one business category').max(160),
        description: z.string().min(10, 'Tell customers about your craft (min 10 characters)').max(1200),
        addressLine: z.string().min(5, 'Complete street address is required').max(250),
        publicArea: z.string().min(2, 'Public neighbourhood area is required').max(120),
        city: z.string().min(2, 'City is required').max(80),
        state: z.string().min(2, 'State is required').max(80),
        pinCode: z.string().regex(pinRegex, 'Enter a valid 6-digit PIN code'),
        deliveryRadius: z.string().max(80).optional(),
        fssaiNumber: z.string().max(40).optional(),
        womenOwnedConfirmed: z.union([z.boolean(), z.string()]).transform((v) => v === true || v === 'true'),
      })
      .refine((data) => data.password === data.confirmPassword, {
        message: 'Passwords do not match',
        path: ['confirmPassword'],
      })
      .refine((data) => data.womenOwnedConfirmed === true, {
        message: 'Please confirm this business is owned and operated by a woman entrepreneur.',
        path: ['womenOwnedConfirmed'],
      });

    const parsed = schema.parse(req.body);
    const email = sanitizeText(parsed.email).toLowerCase();
    const phone = normalizePhone(parsed.phone);

    const existing = await User.findOne({ $or: [{ email }, { phone }] }).lean();
    if (existing) {
      return res.status(409).json({
        error:
          existing.email === email
            ? 'An account with this email already exists.'
            : 'An account with this mobile number already exists.',
      });
    }

    const files = req.files || {};
    let profileImageUrl = null;
    if (files.profileImage?.[0]) {
      const up = await uploadFile(files.profileImage[0], 'hernest-sellers');
      profileImageUrl = up?.url || null;
    }
    let idDocumentUrl = null;
    if (files.idDocument?.[0]) {
      const up = await uploadFile(files.idDocument[0], 'hernest-kyc');
      idDocumentUrl = up?.url || null;
    }
    let sampleDocumentUrl = null;
    if (files.sampleDocument?.[0]) {
      const up = await uploadFile(files.sampleDocument[0], 'hernest-kyc');
      sampleDocumentUrl = up?.url || null;
    }
    const sampleImages = [];
    if (Array.isArray(files.productImages)) {
      for (const f of files.productImages.slice(0, 5)) {
        const up = await uploadFile(f, 'hernest-samples');
        if (up?.url) sampleImages.push(up.url);
      }
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);
    const businessName = sanitizeText(parsed.businessName);
    const fullName = sanitizeText(parsed.fullName);
    const category = sanitizeText(parsed.businessCategory);
    const description = sanitizeText(parsed.description);
    const addressLine = sanitizeText(parsed.addressLine);
    const publicArea = sanitizeText(parsed.publicArea);
    const city = sanitizeText(parsed.city);
    const state = sanitizeText(parsed.state);
    const pinCode = sanitizeText(parsed.pinCode);
    const deliveryRadius = sanitizeText(parsed.deliveryRadius || 'Within 5 km (Local)');

    let user;
    let sellerProfile;
    let application;
    try {
      user = await User.create({
        fullName,
        email,
        phone,
        passwordHash,
        role: 'SELLER',
        avatarUrl: profileImageUrl,
      });

      await Cart.create({ userId: user._id, items: [] });

      sellerProfile = await SellerProfile.create({
        userId: user._id,
        businessName,
        slug: slugify(businessName),
        businessCategory: category,
        description,
        addressLine,
        publicArea,
        city,
        state,
        pinCode,
        deliveryRadius,
        profileImageUrl,
        fssaiNumber: sanitizeText(parsed.fssaiNumber || '') || null,
        womenOwnedConfirmed: true,
        approvalStatus: 'PENDING',
      });

      application = await SellerApplication.create({
        sellerProfileId: sellerProfile._id,
        fullName,
        email,
        phone,
        businessName,
        category,
        description,
        addressLine,
        publicArea,
        city,
        state,
        pinCode,
        deliveryRadius,
        idDocumentUrl,
        sampleDocumentUrl,
        sampleImages,
        status: 'PENDING',
      });
    } catch (creationErr) {
      // Roll back partial records safely on failure
      if (sellerProfile?._id) await SellerProfile.deleteOne({ _id: sellerProfile._id });
      if (user?._id) {
        await Cart.deleteOne({ userId: user._id });
        await User.deleteOne({ _id: user._id });
      }
      throw creationErr;
    }

    await createNotification({
      userId: user._id,
      title: 'Seller Application Submitted',
      message: `Thank you for registering ${businessName}. Our admin team will review your application within 24-48 hours.`,
      type: 'SELLER_APPLICATION',
      link: '/seller-dashboard',
    });

    await notifyAdmins({
      title: 'New Seller Application',
      message: `${fullName} applied for "${businessName}" (${city}, ${state}).`,
      type: 'ADMIN_KYC',
      link: '/admin-dashboard',
    });

    await sendEmail({
      to: email,
      subject: 'HerNest Market — Seller Application Received',
      text: `Dear ${fullName}, we received your application for ${businessName}. Status: PENDING REVIEW.`,
    });

    const token = signToken({ sub: user._id.toString(), role: user.role });
    setAuthCookie(res, token);

    res.status(201).json({
      message: 'Seller application submitted successfully and is pending admin review.',
      user: formatUser(user, sellerProfile, application),
      application: application.toJSON(),
    });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({
        error: err.errors[0]?.message || 'Validation failed.',
        details: err.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      });
    }
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const parsed = loginSchema.parse(req.body);
    const email = sanitizeText(parsed.email).toLowerCase();

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ error: 'Your account has been deactivated. Contact the administrator.' });
    }

    const valid = await bcrypt.compare(parsed.password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken({ sub: user._id.toString(), role: user.role });
    setAuthCookie(res, token);

    const fullUser = await loadFullUser(user._id);
    res.json({
      message: 'Signed in successfully.',
      user: fullUser,
    });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid credentials format.' });
    }
    next(err);
  }
}

function logout(_req, res) {
  clearAuthCookie(res);
  res.json({ message: 'Signed out successfully.' });
}

async function getMe(req, res, next) {
  try {
    const fullUser = await loadFullUser(req.user.id);
    res.json({ user: fullUser });
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const schema = z.object({
      fullName: z.string().min(2).max(100).optional(),
      phone: z.string().regex(phoneRegex, 'Enter a valid mobile number').optional(),
      preferredCity: z.string().max(80).optional(),
      preferredArea: z.string().max(120).optional(),
      deliveryNotes: z.string().max(400).optional(),
    });
    const parsed = schema.parse(req.body);

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    if (parsed.fullName) user.fullName = sanitizeText(parsed.fullName);
    if (parsed.phone) user.phone = normalizePhone(parsed.phone);

    if (req.file) {
      const up = await uploadFile(req.file, 'hernest-avatars');
      if (up?.url) user.avatarUrl = up.url;
    }

    if (user.role === 'CUSTOMER') {
      user.customerProfile = {
        preferredCity:
          parsed.preferredCity !== undefined
            ? sanitizeText(parsed.preferredCity) || null
            : user.customerProfile?.preferredCity || null,
        preferredArea:
          parsed.preferredArea !== undefined
            ? sanitizeText(parsed.preferredArea) || null
            : user.customerProfile?.preferredArea || null,
        deliveryNotes:
          parsed.deliveryNotes !== undefined
            ? sanitizeText(parsed.deliveryNotes) || null
            : user.customerProfile?.deliveryNotes || null,
      };
    }

    await user.save();
    const fullUser = await loadFullUser(user._id);

    res.json({
      message: 'Profile updated successfully.',
      user: fullUser,
    });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid profile data.' });
    }
    next(err);
  }
}

module.exports = {
  registerCustomer,
  registerSeller,
  login,
  logout,
  getMe,
  updateProfile,
};
