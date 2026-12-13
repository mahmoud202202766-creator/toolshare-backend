const Tool = require("../models/Tool");
const Booking = require("../models/Booking");
const Review = require("../models/Review");
const Payment = require("../models/Payment");

const getOwnerDashboard = async (ownerId) => {
  const ownerTools = await Tool.find({ ownerId }).lean();

  const totalTools = ownerTools.length;

  const activeTools = ownerTools.filter(
    (tool) => tool.isActive === true,
  ).length;

  const inactiveTools = ownerTools.filter(
    (tool) => tool.isActive === false,
  ).length;

  const [ownerBookings, paidPayments] = await Promise.all([
    Booking.find({ ownerId }).lean(),
    Payment.find({ ownerId, status: "paid" })
      .select("bookingId amount")
      .lean(),
  ]);

  const paidBookingIds = new Set(
    paidPayments.map((payment) => payment.bookingId.toString()),
  );

  const totalBookings = ownerBookings.length;

  const pending = ownerBookings.filter(
    (booking) => booking.status === "pending",
  ).length;

  const accepted = ownerBookings.filter(
    (booking) => booking.status === "accepted",
  ).length;

  const rejected = ownerBookings.filter(
    (booking) => booking.status === "rejected",
  ).length;

  const completed = ownerBookings.filter(
    (booking) => booking.status === "completed",
  ).length;

  const cancelled = ownerBookings.filter(
    (booking) => booking.status === "cancelled",
  ).length;

  const paidOrCompleted = ownerBookings.filter(
    (booking) =>
      booking.status === "completed" ||
      (booking.status === "accepted" &&
        paidBookingIds.has(booking._id.toString())),
  ).length;

  const revenue = Number(
    paidPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0).toFixed(2),
  );

  const ownerToolIds = ownerTools.map((tool) => tool._id);

  const ownerReviews = await Review.find({
    toolId: { $in: ownerToolIds },
  }).lean();

  const totalReviews = ownerReviews.length;

  const totalRating = ownerReviews.reduce(
    (sum, review) => sum + review.rating,
    0,
  );

  const averageRating =
    totalReviews === 0 ? 0 : Number((totalRating / totalReviews).toFixed(1));

  return {
    tools: {
      total: totalTools,
      active: activeTools,
      inactive: inactiveTools,
    },
    bookings: {
      total: totalBookings,
      pending,
      accepted,
      rejected,
      completed,
      cancelled,
      paid: paidBookingIds.size,
      paidOrCompleted,
    },
    reviews: {
      total: totalReviews,
      averageRating,
    },
    revenue,
  };
};

module.exports = {
  getOwnerDashboard,
};
