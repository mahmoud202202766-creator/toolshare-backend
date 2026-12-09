const bookings = require("../data/bookings");
const reviews = require("../data/reviews");
const tools = require("../data/tools");

// Generate unique review IDs.
let nextReviewId =
  reviews.reduce(
    (maxId, review) => Math.max(maxId, Number(review.id) || 0),
    0,
  ) + 1;

const createReview = (reviewData, renterId) => {
  if (
    !reviewData ||
    typeof reviewData !== "object" ||
    Array.isArray(reviewData)
  ) {
    return false;
  }

  if (
    !Number.isInteger(reviewData.rating) ||
    reviewData.rating < 1 ||
    reviewData.rating > 5
  ) {
    return false;
  }

  if (
    reviewData.comment !== undefined &&
    typeof reviewData.comment !== "string"
  ) {
    return false;
  }

  const comment = reviewData.comment?.trim() ?? "";

  if (comment.length > 1000) {
    return false;
  }

  const bookingId = Number(reviewData.bookingId);

  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
    return false;
  }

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

  const alreadyReviewed = reviews.some(
    (review) => review.bookingId === bookingId,
  );

  if (alreadyReviewed) {
    return false;
  }

  const newReview = {
    id: nextReviewId++,
    bookingId,
    toolId: booking.toolId,
    renterId,
    rating: reviewData.rating,
    comment,
    createdAt: new Date().toISOString(),
  };

  reviews.push(newReview);

  return newReview;
};

const getToolReviews = (toolId) => {
  const id = Number(toolId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return null;
  }

  const tool = tools.find((tool) => tool.id === id);

  if (!tool) {
    return null;
  }

  return reviews.filter((review) => review.toolId === id);
};

module.exports = {
  createReview,
  getToolReviews,
};
