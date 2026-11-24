const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/verifyToken");
const { createTool } = require("../controllers/toolController");

router.post("/", verifyToken, createTool);

module.exports = router;
