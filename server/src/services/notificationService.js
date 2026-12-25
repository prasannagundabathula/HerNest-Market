const { Notification, User } = require('../models');

async function createNotification({ userId, title, message, type = 'INFO', link = null }) {
  try {
    return await Notification.create({ userId, title, message, type, link });
  } catch (err) {
    console.error('Notification creation error:', err.message);
    return null;
  }
}

async function notifyAdmins({ title, message, type = 'INFO', link = '/admin-dashboard' }) {
  try {
    const admins = await User.find({ role: 'ADMIN', isActive: true }).select('_id').lean();
    if (!admins.length) return;
    await Notification.insertMany(
      admins.map((a) => ({
        userId: a._id,
        title,
        message,
        type,
        link,
      }))
    );
  } catch (err) {
    console.error('Admin notification error:', err.message);
  }
}

module.exports = { createNotification, notifyAdmins };
