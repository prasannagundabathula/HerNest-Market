const { Notification } = require('../models');

async function listNotifications(req, res, next) {
  try {
    const notifications = await Notification.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(40);
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({
      notifications: notifications.map((n) => n.toJSON()),
      unreadCount,
    });
  } catch (err) {
    next(err);
  }
}

async function markRead(req, res, next) {
  try {
    const { id } = req.params;
    await Notification.updateMany({ _id: id, userId: req.user.id }, { $set: { isRead: true } });
    res.json({ message: 'Notification marked as read.' });
  } catch (err) {
    next(err);
  }
}

async function markAllRead(req, res, next) {
  try {
    await Notification.updateMany({ userId: req.user.id, isRead: false }, { $set: { isRead: true } });
    res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { listNotifications, markRead, markAllRead };
