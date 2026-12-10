const {
  createReview: createReviewService,
  getToolReviews: getToolReviewsService,
} = require("../services/reviewService");

const createReview = async (req, res) => {
  const result = await createReviewService(req.body, req.user.id);

  if (result === null) {
    return res.status(404).json({
      success: false,
      message: "Booking not found",
    });
  }

  if (result === false) {
    return res.status(400).json({
      success: false,
      message: "review is invalid",
    });
  }

  return res.status(201).json({
    success: true,
    message: "review create successfully",
    review: result,
  });
};

const getToolReviews = async (req, res) => {
  const result = await getToolReviewsService(req.params.toolId);

  if (result === null) {
    return res.status(404).json({
      success: false,
      message: "tool not found",
    });
  }

  return res.status(200).json({
    success: true,
    reviews: result,
  });
};

module.exports = {
  createReview,
  getToolReviews,
};
