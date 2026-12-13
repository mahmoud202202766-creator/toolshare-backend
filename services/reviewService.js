const mongoose = require("mongoose");

const Review = require("../models/Review");
const Booking = require("../models/Booking");
const Tool = require("../models/Tool");

const createReview = async (reviewData, renterId) => {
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

  const { bookingId } = reviewData;

  if (!mongoose.isValidObjectId(bookingId)) {
    return false;
  }

  const booking = await Booking.findById(bookingId);

  if (!booking) {
    return null;
  }

  if (booking.renterId.toString() !== renterId.toString()) {
    return false;
  }

  if (booking.status !== "completed") {
    return false;
  }

  const alreadyReviewed = await Review.exists({ bookingId });

  if (alreadyReviewed) {
    return false;
  }

  try {
    const newReview = await Review.create({
      bookingId: booking._id,
      toolId: booking.toolId,
      renterId,
      rating: reviewData.rating,
      comment,
    });

    return newReview;
  } catch (error) {
    if (error.code === 11000) {
      return false;
    }

    throw error;
  }
};

const getToolReviews = async (toolId) => {
  if (!mongoose.isValidObjectId(toolId)) {
    return null;
  }

  const tool = await Tool.findById(toolId);

  if (!tool) {
    return null;
  }

  const reviews = await Review.find({ toolId })
    .populate("renterId", "name")
    .sort({ createdAt: -1 })
    .lean();

  return reviews.map((review) => ({
    ...review,
    renterId: review.renterId?._id?.toString() ?? review.renterId?.toString(),
    reviewerName: review.renterId?.name || "Verified renter",
  }));
};

module.exports = {
  createReview,
  getToolReviews,
};
