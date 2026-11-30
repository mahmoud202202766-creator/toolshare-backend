const tools = require("../data/tools");
const bookings = require("../data/bookings");
const reviews = require("../data/reviews");

const getOwnerDashboard = (ownerId) => {
  const ownerTools = tools.filter((tool) => tool.ownerId === ownerId);
  const totalTools = ownerTools.length;
  const activeTools = ownerTools.filter(
    (ownerTool) => ownerTool.isActive === true,
  ).length;
  const inactiveTools = ownerTools.filter(
    (ownerTool) => ownerTool.isActive === false,
  ).length;

  const ownerBookings = bookings.filter(
    (booking) => booking.ownerId === ownerId,
  );
  const totalBookings = ownerBookings.length;
  const pending = ownerBookings.filter(
    (ownerBooking) => ownerBooking.status === "pending",
  ).length;
  const accepted = ownerBookings.filter(
    (ownerBooking) => ownerBooking.status === "accepted",
  ).length;
  const rejected = ownerBookings.filter(
    (ownerBooking) => ownerBooking.status === "rejected",
  ).length;
  const completed = ownerBookings.filter(
    (ownerBooking) => ownerBooking.status === "completed",
  ).length;
  const cancelled = ownerBookings.filter(
    (ownerBooking) => ownerBooking.status === "cancelled",
  ).length;

  const ownerToolIds = ownerTools.map((tool) => tool.id);

  const ownerReviews = reviews.filter((review) =>
    ownerToolIds.includes(review.toolId),
  );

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
