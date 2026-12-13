const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
    },
    renterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    amountCents: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      required: true,
      default: "EGP",
    },
    status: {
      type: String,
      enum: ["creating", "pending", "creation_unknown", "paid", "failed"],
      default: "creating",
    },
    paymobOrderId: {
      type: Number,
      default: null,
    },
    paymobIntentionId: {
      type: String,
      default: null,
    },
    paymobTransactionId: {
      type: Number,
      default: null,
    },
    checkoutUrl: {
      type: String,
      default: null,
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

// Prevent multiple active or paid payments for the same booking.
paymentSchema.index(
  { bookingId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      $or: [
        { status: "creating" },
        { status: "pending" },
        { status: "creation_unknown" },
        { status: "paid" },
      ],
    },
  },
);

// Each Paymob order belongs to one payment.
paymentSchema.index(
  { paymobOrderId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      paymobOrderId: { $type: "number" },
    },
  },
);

const Payment = mongoose.model("Payment", paymentSchema);

module.exports = Payment;
