const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/verifyToken");

const {
  createBooking,
  getMyBookings,
  getIncomingBookings,
  updateBookingStatus,
  cancelBooking,
} = require("../controllers/bookingController");

router.post("/", verifyToken, createBooking);
router.get("/mine", verifyToken, getMyBookings);
router.get("/incoming", verifyToken, getIncomingBookings);
router.patch("/:id/status", verifyToken, updateBookingStatus);
router.patch("/:id/cancel", verifyToken, cancelBooking);
module.exports = router;
