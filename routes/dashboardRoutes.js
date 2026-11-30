const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/verifyToken");

const { getOwnerDashboard } = require("../controllers/dashboardController");

router.get("/", verifyToken, getOwnerDashboard);

module.exports = router;
