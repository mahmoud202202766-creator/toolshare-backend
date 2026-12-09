const payments = require("../data/payments");
const bookings = require("../data/bookings");
const tools = require("../data/tools");

let nextPaymentId = 1;

const ACTIVE_PAYMENT_STATUSES = ["creating", "pending", "creation_unknown"];

const FINAL_PAYMENT_STATUSES = ["paid", "failed"];

const createPayment = async (bookingId, renterId, billingData = {}) => {
  const id = Number(bookingId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return { error: "Invalid booking ID", status: 400 };
  }

  const booking = bookings.find((item) => item.id === id);

  if (!booking) {
    return { error: "Booking not found", status: 404 };
  }

  if (booking.renterId !== renterId) {
    return {
      error: "You are not allowed to pay for this booking",
      status: 403,
    };
  }

  if (booking.status !== "pending") {
    return {
      error: "Only pending bookings can be paid",
      status: 400,
    };
  }

  const existingPayment = payments.find(
    (payment) =>
      payment.bookingId === id &&
      ACTIVE_PAYMENT_STATUSES.includes(payment.status),
  );

  if (existingPayment) {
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

  const tool = tools.find((item) => item.id === booking.toolId);

  if (!tool) {
    return { error: "Tool not found", status: 404 };
  }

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

  const amountCents = Math.round(Number(booking.totalPrice) * 100);

  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    return { error: "Invalid booking amount", status: 400 };
  }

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

  const payment = {
    id: nextPaymentId++,
    bookingId: booking.id,
    renterId,
    ownerId: booking.ownerId,
    amount: amountCents / 100,
    amountCents,
    currency,
    status: "creating",
    paymobOrderId: null,
    paymobIntentionId: null,
    paymobTransactionId: null,
    createdAt: new Date().toISOString(),
    paidAt: null,
  };

  // Reserve the payment before contacting Paymob.
  // This prevents simultaneous payment creation requests.
  payments.push(payment);

  const optionalBillingValue = (value, fallback = "NA") =>
    typeof value === "string" && value.trim() ? value.trim() : fallback;

  const requestBody = {
    amount: amountCents,
    currency,
    payment_methods: [integrationId],

    items: [
      {
        name: tool.title,
        amount: amountCents,
        description: `ToolShare booking #${booking.id}`,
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

    special_reference: `toolshare-booking-${booking.id}-payment-${payment.id}`,

    notification_url: PAYMOB_NOTIFICATION_URL,

    ...(process.env.PAYMOB_REDIRECTION_URL && {
      redirection_url: process.env.PAYMOB_REDIRECTION_URL,
    }),

    extras: {
      payment_id: payment.id,
      booking_id: booking.id,
    },
  };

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

      return {
        error: "Paymob returned an invalid response",
        status: 502,
      };
    }

    if (!response.ok) {
      console.error("Paymob intention error:", result);

      payment.status = "failed";

      return {
        error: "Failed to create Paymob payment intention",
        status: 502,
      };
    }

    const orderId = Number(result.intention_order_id);

    if (
      !result.client_secret ||
      !result.id ||
      !Number.isSafeInteger(orderId) ||
      orderId <= 0
    ) {
      console.error("Invalid Paymob response:", result);

      payment.status = "creation_unknown";

      return {
        error: "Invalid response received from Paymob",
        status: 502,
      };
    }

    payment.paymobOrderId = orderId;
    payment.paymobIntentionId = result.id;
    payment.status = "pending";

    const checkoutUrl = new URL("https://accept.paymob.com/unifiedcheckout/");

    checkoutUrl.searchParams.set("publicKey", PAYMOB_PUBLIC_KEY);
    checkoutUrl.searchParams.set("clientSecret", result.client_secret);

    return {
      payment: { ...payment },
      checkoutUrl: checkoutUrl.toString(),
    };
  } catch (error) {
    console.error("Paymob connection error:", error);

    // Paymob might have received the request.
    // Do not automatically create another intention.
    payment.status = "creation_unknown";

    return {
      error:
        "Could not confirm payment creation status. Check Paymob before retrying",
      status: 502,
    };
  }
};

const getMyPayments = (renterId) => {
  return payments
    .filter((payment) => payment.renterId === renterId)
    .map((payment) => ({ ...payment }));
};

const handlePaymobWebhook = (transaction) => {
  if (!transaction || typeof transaction !== "object") {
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

  const payment = payments.find((item) => item.paymobOrderId === orderId);

  if (!payment) {
    return {
      error: "Payment not found",
      status: 404,
    };
  }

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

  // Ignore the same transaction if it was already processed.
  if (payment.paymobTransactionId === transactionId) {
    return {
      success: true,
      message: "Transaction already processed",
    };
  }

  // A final payment status cannot be overwritten.
  if (FINAL_PAYMENT_STATUSES.includes(payment.status)) {
    return {
      success: true,
      message: "Payment has already reached a final state",
    };
  }

  // Only process final Paymob transaction results.
  if (transaction.pending === true) {
    return {
      success: true,
      message: "Payment is not in a final state yet",
    };
  }

  if (transaction.success === true && transaction.pending === false) {
    payment.status = "paid";
    payment.paidAt = new Date().toISOString();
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
