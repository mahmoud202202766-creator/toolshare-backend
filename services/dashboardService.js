const Tool = require("../models/Tool");
const Booking = require("../models/Booking");
const Review = require("../models/Review");

const getOwnerDashboard = async (ownerId) => {
  const ownerTools = await Tool.find({ ownerId });

  const totalTools = ownerTools.length;

  const activeTools = ownerTools.filter(
    (tool) => tool.isActive === true,
  ).length;

  const inactiveTools = ownerTools.filter(
    (tool) => tool.isActive === false,
  ).length;

  const ownerBookings = await Booking.find({ ownerId });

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

  const ownerToolIds = ownerTools.map((tool) => tool._id);

  const ownerReviews = await Review.find({
    toolId: { $in: ownerToolIds },
  });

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
    },
    reviews: {
      total: totalReviews,
      averageRating,
    },
  };
};

module.exports = {
  getOwnerDashboard,
};
