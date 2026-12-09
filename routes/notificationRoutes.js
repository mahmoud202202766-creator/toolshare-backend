const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/verifyToken");

const {
  handleGetNotifications,
  handleGetUnreadNotifications,
  handleMarkAsRead,
  handleMarkAllAsRead,
  handleDeleteNotification,
} = require("../controllers/notificationController");

router.use(verifyToken);

router.get("/", handleGetNotifications);
router.get("/unread", handleGetUnreadNotifications);
router.patch("/read-all", handleMarkAllAsRead);
router.patch("/:id/read", handleMarkAsRead);
router.delete("/:id", handleDeleteNotification);

module.exports = router;
