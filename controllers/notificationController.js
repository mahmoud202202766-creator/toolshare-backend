const {
  getUserNotifications,
  getUnreadNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} = require("../services/notificationService");

const handleGetNotifications = async (req, res) => {
  const notifications = await getUserNotifications(req.user.id);

  return res.status(200).json({
    success: true,
    count: notifications.length,
    notifications,
  });
};

const handleGetUnreadNotifications = async (req, res) => {
  const notifications = await getUnreadNotifications(req.user.id);

  return res.status(200).json({
    success: true,
    count: notifications.length,
    notifications,
  });
};

const handleMarkAsRead = async (req, res) => {
  const notification = await markNotificationAsRead(req.params.id, req.user.id);

  if (!notification) {
    return res.status(404).json({
      success: false,
      message: "Notification not found",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Notification marked as read",
    notification,
  });
};

const handleMarkAllAsRead = async (req, res) => {
  const count = await markAllNotificationsAsRead(req.user.id);

  return res.status(200).json({
    success: true,
    message: "All notifications marked as read",
    count,
  });
};

const handleDeleteNotification = async (req, res) => {
  const deleted = await deleteNotification(req.params.id, req.user.id);

  if (!deleted) {
    return res.status(404).json({
      success: false,
      message: "Notification not found",
    });
  }

  return res.status(200).json({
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
