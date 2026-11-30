const bookings = require("../data/bookings");
const reviews = require("../data/reviews");
const tools = require("../data/tools");

const createReview = (reviewData, renterId) => {
  if (
    !Number.isInteger(reviewData.rating) ||
    !(reviewData.rating >= 1 && reviewData.rating <= 5)
  ) {
    return false;
  }
  if (
    reviewData.comment !== undefined &&
    typeof reviewData.comment !== "string"
  ) {
    return false;
  }

  const bookingId = Number(reviewData.bookingId);
  const booking = bookings.find((booking) => booking.id === bookingId);
  if (!booking) {
    return null;
  }
  if (booking.renterId !== renterId) {
    return false;
  }
  if (booking.status !== "completed") {
    return false;
  }
  const result = reviews.some((review) => review.bookingId === bookingId);
  if (result) {
    return false;
  }
  const newReview = {
    id: reviews.length + 1,
    bookingId: bookingId,
    toolId: booking.toolId,
    renterId: renterId,
    rating: reviewData.rating,
    comment: reviewData.comment === undefined ? "" : reviewData.comment,
    createdAt: new Date().toISOString(),
  };
  reviews.push(newReview);
  return newReview;
};

const getToolReviews = (toolId) => {
  const id = Number(toolId);
  const tool = tools.find((tool) => tool.id === id);
  if (!tool) {
    return null;
  }
  const toolReviews = reviews.filter((review) => review.toolId === id);
  return toolReviews;
};

module.exports = {
  createReview,
  getToolReviews,
};
