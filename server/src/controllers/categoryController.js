const { z } = require('zod');
const { Category, Product } = require('../models');
const { sanitizeText, slugify } = require('../utils/sanitize');

async function listCategories(_req, res, next) {
  try {
    const categories = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
    const counts = await Product.aggregate([
      { $match: { moderationStatus: 'APPROVED', isAvailable: true } },
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

    res.json({
      categories: categories.map((cat) => ({
        ...cat.toJSON(),
        _count: { products: countMap.get(cat._id.toString()) || 0 },
      })),
    });
  } catch (err) {
    next(err);
  }
}

async function listAllCategoriesAdmin(_req, res, next) {
  try {
    const categories = await Category.find().sort({ sortOrder: 1, name: 1 });
    const counts = await Product.aggregate([
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

    res.json({
      categories: categories.map((cat) => ({
        ...cat.toJSON(),
        _count: { products: countMap.get(cat._id.toString()) || 0 },
      })),
    });
  } catch (err) {
    next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const schema = z.object({
      name: z.string().min(2).max(80),
      description: z.string().min(4).max(300),
      imageUrl: z.string().max(400).optional(),
      sortOrder: z.coerce.number().int().min(0).max(999).optional(),
    });
    const parsed = schema.parse(req.body);
    const name = sanitizeText(parsed.name);

    const category = await Category.create({
      name,
      slug: slugify(name),
      description: sanitizeText(parsed.description),
      imageUrl: parsed.imageUrl ? sanitizeText(parsed.imageUrl) : null,
      sortOrder: parsed.sortOrder ?? 10,
    });

    res.status(201).json({ message: 'Category created.', category: category.toJSON() });
  } catch (err) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: err.errors[0]?.message || 'Invalid category data.' });
    }
    next(err);
  }
}

async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;
    const schema = z.object({
      name: z.string().min(2).max(80).optional(),
      description: z.string().min(4).max(300).optional(),
      isActive: z.boolean().optional(),
      sortOrder: z.coerce.number().int().min(0).max(999).optional(),
    });
    const parsed = schema.parse(req.body);

    const update = {};
    if (parsed.name) update.name = sanitizeText(parsed.name);
    if (parsed.description) update.description = sanitizeText(parsed.description);
    if (parsed.isActive !== undefined) update.isActive = parsed.isActive;
    if (parsed.sortOrder !== undefined) update.sortOrder = parsed.sortOrder;

    const category = await Category.findByIdAndUpdate(id, update, { returnDocument: 'after', runValidators: true });
    if (!category) return res.status(404).json({ error: 'Category not found.' });

    res.json({ message: 'Category updated.', category: category.toJSON() });
  } catch (err) {
    next(err);
  }
}

async function deleteCategory(req, res, next) {
  try {
    const { id } = req.params;
    const count = await Product.countDocuments({ categoryId: id });
    if (count > 0) {
      return res.status(400).json({
        error: `Cannot delete category with ${count} linked products. Reassign or remove them first.`,
      });
    }
    const deleted = await Category.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ error: 'Category not found.' });
    res.json({ message: 'Category deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listCategories,
  listAllCategoriesAdmin,
  createCategory,
  updateCategory,
  deleteCategory,
};
