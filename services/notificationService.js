const notifications = require("../data/notifications");

let nextNotificationId = 1;

const createNotification = (userId, title, message, type, relatedId = null) => {
  const notification = {
    id: nextNotificationId++,
    userId,
    title,
    message,
    type,
    relatedId,
    isRead: false,
    createdAt: new Date().toISOString(),
  };

  notifications.push(notification);

  return notification;
};

const getUserNotifications = (userId) => {
  return notifications.filter((notification) => notification.userId === userId);
};

const getUnreadNotifications = (userId) => {
  return notifications.filter(
    (notification) => notification.userId === userId && !notification.isRead,
  );
};

const markNotificationAsRead = (notificationId, userId) => {
  const notification = notifications.find(
    (notification) =>
      notification.id === notificationId && notification.userId === userId,
  );

  if (!notification) return null;

  notification.isRead = true;

  return notification;
};

const markAllNotificationsAsRead = (userId) => {
  const userNotifications = getUserNotifications(userId);

  userNotifications.forEach((notification) => {
    notification.isRead = true;
  });

  return userNotifications;
};

const deleteNotification = (notificationId, userId) => {
  const index = notifications.findIndex(
    (notification) =>
      notification.id === notificationId && notification.userId === userId,
  );

  if (index === -1) return false;

  notifications.splice(index, 1);

  return true;
};

module.exports = {
  createNotification,
  getUserNotifications,
  getUnreadNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
};
