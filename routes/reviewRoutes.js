const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/verifyToken");

const {
  createReview,
  getToolReviews,
} = require("../controllers/reviewController");

router.post("/", verifyToken, createReview);

router.get("/tool/:toolId", getToolReviews);


module.exports = router;