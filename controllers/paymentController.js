const {
  createPayment,
  getMyPayments,
  handlePaymobWebhook: processPaymobWebhook,
} = require("../services/paymentService");

const verifyPaymobHmac = require("../utils/paymobHmac");

const handleCreatePayment = async (req, res) => {
  try {
    const result = await createPayment(
      req.params.bookingId,
      req.user.id,
      req.body,
    );

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error,
        ...(result.details && { details: result.details }),
      });
    }

    return res.status(result.reused ? 200 : 201).json({
      success: true,
      message: result.reused
        ? "Resuming existing payment session"
        : "Payment intention created successfully",
      payment: result.payment,
      checkoutUrl: result.checkoutUrl,
    });
  } catch (error) {
    console.error("Create payment controller error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error while creating payment",
    });
  }
};

const handleGetMyPayments = async (req, res) => {
  try {
    const payments = await getMyPayments(req.user.id);

    return res.status(200).json({
      success: true,
      count: payments.length,
      payments,
    });
  } catch (error) {
    console.error("Get payments controller error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve payments",
    });
  }
};

const handlePaymobWebhook = async (req, res) => {
  try {
    const transaction = req.body?.obj;
    const receivedHmac = req.query.hmac;

    if (!verifyPaymobHmac(transaction, receivedHmac)) {
      return res.status(403).json({
        success: false,
        message: "Invalid Paymob HMAC",
      });
    }

    const result = await processPaymobWebhook(transaction);

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error,
      });
    }

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error("Paymob webhook controller error:", error);

    return res.status(500).json({
      success: false,
      message: "Webhook processing failed",
    });
  }
};

module.exports = {
  handleCreatePayment,
  handleGetMyPayments,
  handlePaymobWebhook,
};
