const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/verifyToken");

const {
  handleCreatePayment,
  handleGetMyPayments,
  handlePaymobWebhook,
} = require("../controllers/paymentController");

// Public route: Paymob calls this endpoint.
router.post("/webhook", handlePaymobWebhook);

// Protected routes.
router.use(verifyToken);

router.post("/booking/:bookingId", handleCreatePayment);
router.get("/mine", handleGetMyPayments);

module.exports = router;
