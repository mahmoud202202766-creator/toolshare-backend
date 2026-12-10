const mongoose = require("mongoose");

const Notification = require("../models/Notification");

const createNotification = async (
  userId,
  title,
  message,
  type,
  relatedId = null,
) => {
  return Notification.create({
    userId,
    title,
    message,
    type,
    relatedId,
  });
};

const getUserNotifications = async (userId) => {
  return Notification.find({ userId }).sort({ createdAt: -1 });
};

const getUnreadNotifications = async (userId) => {
  return Notification.find({
    userId,
    isRead: false,
  }).sort({ createdAt: -1 });
};

const markNotificationAsRead = async (notificationId, userId) => {
  if (!mongoose.isValidObjectId(notificationId)) {
    return null;
  }

  return Notification.findOneAndUpdate(
    {
      _id: notificationId,
      userId,
    },
    { isRead: true },
    { new: true },
  );
};

const markAllNotificationsAsRead = async (userId) => {
  const result = await Notification.updateMany(
    { userId, isRead: false },
    { isRead: true },
  );

  return result.modifiedCount;
};

const deleteNotification = async (notificationId, userId) => {
  if (!mongoose.isValidObjectId(notificationId)) {
    return false;
  }

  const result = await Notification.findOneAndDelete({
    _id: notificationId,
    userId,
  });

  return Boolean(result);
};

module.exports = {
  createNotification,
  getUserNotifications,
  getUnreadNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
};
