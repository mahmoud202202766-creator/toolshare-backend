const {
  getUserNotifications,
  getUnreadNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} = require("../services/notificationService");

const handleGetNotifications = async (req, res) => {
  try {
    const notifications = await getUserNotifications(req.user.id);

    return res.status(200).json({
      success: true,
      count: notifications.length,
      notifications,
    });
  } catch (error) {
    console.error("Get notifications error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const handleGetUnreadNotifications = async (req, res) => {
  try {
    const notifications = await getUnreadNotifications(req.user.id);

    return res.status(200).json({
      success: true,
      count: notifications.length,
      notifications,
    });
  } catch (error) {
    console.error("Get unread notifications error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const handleMarkAsRead = async (req, res) => {
  try {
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
  } catch (error) {
    console.error("Mark notification read error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const handleMarkAllAsRead = async (req, res) => {
  try {
    const count = await markAllNotificationsAsRead(req.user.id);

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      count,
    });
  } catch (error) {
    console.error("Mark all notifications read error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const handleDeleteNotification = async (req, res) => {
  try {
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
  } catch (error) {
    console.error("Delete notification error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  handleGetNotifications,
  handleGetUnreadNotifications,
  handleMarkAsRead,
  handleMarkAllAsRead,
  handleDeleteNotification,
};
