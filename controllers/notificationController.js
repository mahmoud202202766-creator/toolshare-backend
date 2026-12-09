const {
  getUserNotifications,
  getUnreadNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} = require("../services/notificationService");

const handleGetNotifications = (req, res) => {
  const notifications = getUserNotifications(req.user.id);

  res.status(200).json({
    success: true,
    count: notifications.length,
    notifications,
  });
};

const handleGetUnreadNotifications = (req, res) => {
  const notifications = getUnreadNotifications(req.user.id);

  res.status(200).json({
    success: true,
    count: notifications.length,
    notifications,
  });
};

const handleMarkAsRead = (req, res) => {
  const notification = markNotificationAsRead(
    Number(req.params.id),
    req.user.id,
  );

  if (!notification) {
    return res.status(404).json({
      success: false,
      message: "Notification not found",
    });
  }

  res.status(200).json({
    success: true,
    message: "Notification marked as read",
    notification,
  });
};

const handleMarkAllAsRead = (req, res) => {
  const notifications = markAllNotificationsAsRead(req.user.id);

  res.status(200).json({
    success: true,
    message: "All notifications marked as read",
    count: notifications.length,
  });
};

const handleDeleteNotification = (req, res) => {
  const deleted = deleteNotification(Number(req.params.id), req.user.id);

  if (!deleted) {
    return res.status(404).json({
      success: false,
      message: "Notification not found",
    });
  }

  res.status(200).json({
    success: true,
    message: "Notification deleted successfully",
  });
};

module.exports = {
  handleGetNotifications,
  handleGetUnreadNotifications,
  handleMarkAsRead,
  handleMarkAllAsRead,
  handleDeleteNotification,
};
