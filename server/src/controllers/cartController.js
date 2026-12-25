const { z } = require('zod');
const { Cart, Product, isValidObjectId } = require('../models');
const { sanitizeText } = require('../utils/sanitize');
const { formatProduct } = require('../utils/serialize');

const DELIVERY_FEE_FLAT = 60;
const FREE_DELIVERY_THRESHOLD = 1500;

async function ensureCart(userId) {
  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = await Cart.create({ userId, items: [] });
  }
  return cart;
}

async function formatCartResponse(userId) {
  const cart = await ensureCart(userId);
  await cart.populate({
    path: 'items.productId',
    populate: [
      { path: 'sellerId', select: 'businessName publicArea city isAcceptingOrders' },
      { path: 'categoryId', select: 'name slug' },
    ],
  });

  const formattedItems = [];
  for (const item of cart.items) {
    if (!item.productId || typeof item.productId !== 'object' || !item.productId.name) {
      continue;
    }
    const product = formatProduct(item.productId);
    const unitPrice = Number(product.price);
    formattedItems.push({
      id: item._id.toString(),
      productId: product.id,
      quantity: item.quantity,
      customNote: item.customNote,
      lineTotal: unitPrice * item.quantity,
      product,
    });
  }

  // Latest first
  formattedItems.reverse();

  const subtotal = formattedItems.reduce((sum, i) => sum + i.lineTotal, 0);
  const deliveryFee = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE_FLAT;
  const total = subtotal + deliveryFee;
  const itemCount = formattedItems.reduce((sum, i) => sum + i.quantity, 0);

  return {
    cartId: cart._id.toString(),
    items: formattedItems,
    itemCount,
    subtotal,
    deliveryFee,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
    total,
  };
}

async function getCart(req, res, next) {
  try {
    const payload = await formatCartResponse(req.user.id);
    res.json(payload);
  } catch (err) {
    next(err);
  }
}

async function addToCart(req, res, next) {
  try {
    const schema = z.object({
      productId: z.string().min(1),
      quantity: z.coerce.number().int().min(1).max(25).default(1),
      customNote: z.string().max(250).optional(),
    });
    const parsed = schema.parse(req.body);

    if (!isValidObjectId(parsed.productId)) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    const product = await Product.findById(parsed.productId);
    if (!product || product.moderationStatus !== 'APPROVED') {
      return res.status(404).json({ error: 'Product not found or unavailable.' });
    }
    if (!product.isAvailable) {
      return res.status(400).json({ error: 'This product is currently paused by the Home Maker.' });
    }
    if (!product.isMadeToOrder && product.stockQuantity < parsed.quantity) {
      return res.status(400).json({ error: `Only ${product.stockQuantity} unit(s) available in stock.` });
    }

    const cart = await ensureCart(req.user.id);
    const existing = cart.items.find((i) => i.productId.toString() === product._id.toString());

    const nextQty = (existing?.quantity || 0) + parsed.quantity;
    if (!product.isMadeToOrder && nextQty > product.stockQuantity) {
      return res.status(400).json({ error: `Maximum available stock is ${product.stockQuantity}.` });
    }

    if (existing) {
      existing.quantity = nextQty;
      if (parsed.customNote !== undefined) {
        existing.customNote = sanitizeText(parsed.customNote) || null;
      }
    } else {
      cart.items.push({
        productId: product._id,
        quantity: parsed.quantity,
        customNote: parsed.customNote ? sanitizeText(parsed.customNote) : null,
      });
    }

    await cart.save();
    const payload = await formatCartResponse(req.user.id);
    res.status(201).json({ message: 'Added to cart.', ...payload });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid cart request.' });
    }
    next(err);
  }
}

async function updateCartItem(req, res, next) {
  try {
    const { itemId } = req.params;
    const schema = z.object({
      quantity: z.coerce.number().int().min(1).max(25),
    });
    const parsed = schema.parse(req.body);

    const cart = await ensureCart(req.user.id);
    const item = cart.items.id(itemId);
    if (!item) {
      return res.status(404).json({ error: 'Cart item not found.' });
    }
    const product = await Product.findById(item.productId);
    if (!product) {
      return res.status(404).json({ error: 'Product no longer exists.' });
    }
    if (!product.isMadeToOrder && parsed.quantity > product.stockQuantity) {
      return res.status(400).json({ error: `Only ${product.stockQuantity} unit(s) available.` });
    }

    item.quantity = parsed.quantity;
    await cart.save();

    const payload = await formatCartResponse(req.user.id);
    res.json({ message: 'Cart updated.', ...payload });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid quantity.' });
    }
    next(err);
  }
}

async function removeCartItem(req, res, next) {
  try {
    const { itemId } = req.params;
    const cart = await ensureCart(req.user.id);
    cart.items = cart.items.filter((i) => i._id.toString() !== itemId);
    await cart.save();

    const payload = await formatCartResponse(req.user.id);
    res.json({ message: 'Item removed from cart.', ...payload });
  } catch (err) {
    next(err);
  }
}

async function clearCart(req, res, next) {
  try {
    const cart = await ensureCart(req.user.id);
    cart.items = [];
    await cart.save();

    const payload = await formatCartResponse(req.user.id);
    res.json({ message: 'Cart cleared.', ...payload });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
  formatCartResponse,
};
