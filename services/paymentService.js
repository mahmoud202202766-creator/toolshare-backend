const mongoose = require("mongoose");

const Payment = require("../models/Payment");
const Booking = require("../models/Booking");
const Tool = require("../models/Tool");
const { createNotification } = require("./notificationService");

const ACTIVE_PAYMENT_STATUSES = ["creating", "pending", "creation_unknown"];

const FINAL_PAYMENT_STATUSES = ["paid", "failed"];

const createPayment = async (bookingId, renterId, billingData = {}) => {
  // 1. Validate booking ID.
  if (!mongoose.isValidObjectId(bookingId)) {
    return { error: "Invalid booking ID", status: 400 };
  }

  // 2. Find booking.
  const booking = await Booking.findById(bookingId);

  if (!booking) {
    return { error: "Booking not found", status: 404 };
  }

  // 3. Check booking ownership.
  if (booking.renterId.toString() !== renterId.toString()) {
    return {
      error: "You are not allowed to pay for this booking",
      status: 403,
    };
  }

  // 4. Only accepted bookings can be paid.
  if (booking.status !== "accepted") {
    return {
      error: "Only accepted bookings can be paid",
      status: 400,
    };
  }

  // 5. Prevent duplicate active or successful payments.
  const existingPayment = await Payment.findOne({
    bookingId: booking._id,
    status: { $in: [...ACTIVE_PAYMENT_STATUSES, "paid"] },
  });

  if (existingPayment) {
    if (existingPayment.status === "pending" && existingPayment.checkoutUrl) {
      return {
        payment: existingPayment,
        checkoutUrl: existingPayment.checkoutUrl,
        reused: true,
      };
    }

    const messages = {
      paid: "This booking has already been paid",
      creation_unknown:
        "Payment creation status is unknown. Please check Paymob before retrying",
    };

    return {
      error:
        messages[existingPayment.status] ||
        "A payment attempt is already in progress",
      status: 409,
    };
  }

  // 6. Find the booked tool.
  const tool = await Tool.findById(booking.toolId);

  if (!tool) {
    return { error: "Tool not found", status: 404 };
  }

  // 7. Validate billing data.
  if (
    !billingData ||
    typeof billingData !== "object" ||
    Array.isArray(billingData)
  ) {
    return { error: "Invalid billing data", status: 400 };
  }

  const requiredBillingFields = [
    "first_name",
    "last_name",
    "email",
    "phone_number",
  ];

  const hasMissingBillingData = requiredBillingFields.some(
    (field) =>
      typeof billingData[field] !== "string" || !billingData[field].trim(),
  );

  if (hasMissingBillingData) {
    return {
      error: "First name, last name, email and phone number are required",
      status: 400,
    };
  }

  // 8. Calculate payment amount.
  const amountCents = Math.round(Number(booking.totalPrice) * 100);

  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    return { error: "Invalid booking amount", status: 400 };
  }

  // 9. Read Paymob environment variables.
  const {
    PAYMOB_SECRET_KEY,
    PAYMOB_PUBLIC_KEY,
    PAYMOB_HMAC_SECRET,
    PAYMOB_INTEGRATION_ID,
    PAYMOB_NOTIFICATION_URL,
  } = process.env;

  if (
    !PAYMOB_SECRET_KEY ||
    !PAYMOB_PUBLIC_KEY ||
    !PAYMOB_HMAC_SECRET ||
    !PAYMOB_INTEGRATION_ID ||
    !PAYMOB_NOTIFICATION_URL?.startsWith("https://")
  ) {
    return {
      error: "Paymob environment configuration is incomplete",
      status: 500,
    };
  }

  const integrationId = Number(PAYMOB_INTEGRATION_ID);

  if (!Number.isSafeInteger(integrationId) || integrationId <= 0) {
    return {
      error: "Invalid Paymob integration ID",
      status: 500,
    };
  }

  const currency = process.env.PAYMOB_CURRENCY || "EGP";

  // 10. Create payment record in MongoDB.
  let payment;

  try {
    payment = await Payment.create({
      bookingId: booking._id,
      renterId: booking.renterId,
      ownerId: booking.ownerId,
      amount: amountCents / 100,
      amountCents,
      currency,
      status: "creating",
    });
  } catch (error) {
    if (error.code === 11000) {
      const existingPayment = await Payment.findOne({
        bookingId: booking._id,
        status: { $in: [...ACTIVE_PAYMENT_STATUSES, "paid"] },
      });

      if (existingPayment?.status === "paid") {
        return {
          error: "This booking has already been paid",
          status: 409,
        };
      }

      if (existingPayment?.status === "creation_unknown") {
        return {
          error:
            "Payment creation status is unknown. Please check Paymob before retrying",
          status: 409,
        };
      }

      return {
        error: "A payment attempt is already in progress",
        status: 409,
      };
    }

    throw error;
  }

  // 11. Prepare optional billing fields.
  const optionalBillingValue = (value, fallback = "NA") =>
    typeof value === "string" && value.trim() ? value.trim() : fallback;

  // 12. Prepare Paymob intention request.
  const requestBody = {
    amount: amountCents,
    currency,
    payment_methods: [integrationId],

    items: [
      {
        name: tool.title,
        amount: amountCents,
        description: `ToolShare booking #${booking._id}`,
        quantity: 1,
      },
    ],

    billing_data: {
      apartment: optionalBillingValue(billingData.apartment),
      first_name: billingData.first_name.trim(),
      last_name: billingData.last_name.trim(),
      street: optionalBillingValue(billingData.street),
      building: optionalBillingValue(billingData.building),
      phone_number: billingData.phone_number.trim(),
      city: optionalBillingValue(billingData.city, "Cairo"),
      country: optionalBillingValue(billingData.country, "EG"),
      email: billingData.email.trim(),
      floor: optionalBillingValue(billingData.floor),
      state: optionalBillingValue(billingData.state),
    },

    special_reference: `toolshare-booking-${booking._id}-payment-${payment._id}`,

    notification_url: PAYMOB_NOTIFICATION_URL,

    ...(process.env.PAYMOB_REDIRECTION_URL && {
      redirection_url: process.env.PAYMOB_REDIRECTION_URL,
    }),

    extras: {
      payment_id: payment._id.toString(),
      booking_id: booking._id.toString(),
    },
  };

  // 13. Send intention request to Paymob.
  try {
    const response = await fetch("https://accept.paymob.com/v1/intention/", {
      method: "POST",
      headers: {
        Authorization: `Token ${PAYMOB_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    let result;

    try {
      result = await response.json();
    } catch {
      payment.status = "creation_unknown";
      await payment.save();

      return {
        error: "Paymob returned an invalid response",
        status: 502,
      };
    }

    if (!response.ok) {
      console.error("Paymob intention error:", result);

      payment.status = "failed";
      await payment.save();

      return {
        error: "Failed to create Paymob payment intention",
        status: 502,
      };
    }

    // 14. Validate Paymob response.
    const orderId = Number(result.intention_order_id);

    if (
      !result.client_secret ||
      !result.id ||
      !Number.isSafeInteger(orderId) ||
      orderId <= 0
    ) {
      console.error("Invalid Paymob response:", result);

      payment.status = "creation_unknown";
      await payment.save();

      return {
        error: "Invalid response received from Paymob",
        status: 502,
      };
    }

    // 15. Generate checkout URL and update payment with Paymob information.
    const checkoutUrl = new URL("https://accept.paymob.com/unifiedcheckout/");

    checkoutUrl.searchParams.set("publicKey", PAYMOB_PUBLIC_KEY);
    checkoutUrl.searchParams.set("clientSecret", result.client_secret);

    payment.paymobOrderId = orderId;
    payment.paymobIntentionId = String(result.id);
    payment.checkoutUrl = checkoutUrl.toString();
    payment.status = "pending";

    await payment.save();

    return {
      payment,
      checkoutUrl: payment.checkoutUrl,
    };
  } catch (error) {
    console.error("Paymob connection error:", error);

    payment.status = "creation_unknown";
    await payment.save();

    return {
      error:
        "Could not confirm payment creation status. Check Paymob before retrying",
      status: 502,
    };
  }
};

// Get payments belonging to the authenticated renter.
const getMyPayments = async (renterId) => {
  return Payment.find({ renterId }).sort({ createdAt: -1 });
};

// Process Paymob webhook.
const handlePaymobWebhook = async (transaction) => {
  if (
    !transaction ||
    typeof transaction !== "object" ||
    Array.isArray(transaction)
  ) {
    return {
      error: "Invalid transaction data",
      status: 400,
    };
  }

  const orderId = Number(transaction.order?.id);
  const transactionId = Number(transaction.id);

  if (
    !Number.isSafeInteger(orderId) ||
    orderId <= 0 ||
    !Number.isSafeInteger(transactionId) ||
    transactionId <= 0
  ) {
    return {
      error: "Invalid Paymob transaction or order ID",
      status: 400,
    };
  }

  // 1. Find payment by Paymob order ID.
  const payment = await Payment.findOne({
    paymobOrderId: orderId,
  });

  if (!payment) {
    return {
      error: "Payment not found",
      status: 404,
    };
  }

  // 2. Verify payment details.
  if (
    Number(transaction.integration_id) !==
      Number(process.env.PAYMOB_INTEGRATION_ID) ||
    Number(transaction.amount_cents) !== payment.amountCents ||
    transaction.currency !== payment.currency
  ) {
    return {
      error: "Payment details do not match",
      status: 400,
    };
  }

  // 3. Ignore duplicate webhook for the same transaction.
  if (payment.paymobTransactionId === transactionId) {
    return {
      success: true,
      message: "Transaction already processed",
    };
  }

  // 4. Do not overwrite a final payment status.
  if (FINAL_PAYMENT_STATUSES.includes(payment.status)) {
    return {
      success: true,
      message: "Payment has already reached a final state",
    };
  }

  // 5. Only process final transaction results.
  if (transaction.pending === true) {
    return {
      success: true,
      message: "Payment is not in a final state yet",
    };
  }

  if (transaction.success === true && transaction.pending === false) {
    payment.status = "paid";
    payment.paidAt = new Date();
    payment.paymobTransactionId = transactionId;
  } else if (transaction.success === false && transaction.pending === false) {
    payment.status = "failed";
    payment.paymobTransactionId = transactionId;
  } else {
    return {
      error: "Invalid Paymob transaction status",
      status: 400,
    };
  }

  await payment.save();

  if (payment.status === "paid") {
    try {
      await createNotification(
        payment.renterId,
        "Payment Successful",
        "Your ToolShare booking payment was successful",
        "payment",
        payment.bookingId.toString(),
      );
      await createNotification(
        payment.ownerId,
        "Payment Received",
        "A renter has completed payment for your tool booking",
        "payment",
        payment.bookingId.toString(),
      );
    } catch (error) {
      console.error("Failed to create payment notification:", error);
    }
  }

  return {
    success: true,
    message: "Payment callback processed",
  };
};

module.exports = {
  createPayment,
  getMyPayments,
  handlePaymobWebhook,
};
