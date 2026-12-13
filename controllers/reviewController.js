const {
  createReview: createReviewService,
  getToolReviews: getToolReviewsService,
} = require("../services/reviewService");

const createReview = async (req, res) => {
  try {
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
        message: "Review is invalid or booking is not eligible",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Review created successfully",
      review: result,
    });
  } catch (error) {
    console.error("Create review error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const getToolReviews = async (req, res) => {
  try {
    const result = await getToolReviewsService(req.params.toolId);

    if (result === null) {
      return res.status(404).json({
        success: false,
        message: "Tool not found",
      });
    }

    return res.status(200).json({
      success: true,
      reviews: result,
    });
  } catch (error) {
    console.error("Get tool reviews error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  createReview,
  getToolReviews,
};
