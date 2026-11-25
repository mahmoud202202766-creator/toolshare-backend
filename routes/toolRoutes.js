const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/verifyToken");
const {
  createTool,
  getAllTools,
  getTool,
  getMyTools,
  updateTool,
  updateToolActive,
  deleteTool,
} = require("../controllers/toolController");
router.post("/", verifyToken, createTool);
router.get("/", getAllTools);
router.get("/mine", verifyToken, getMyTools);
router.get("/:id", getTool);
router.put("/:id", verifyToken, updateTool);
router.patch("/:id/active", verifyToken, updateToolActive);
router.delete("/:id", verifyToken, deleteTool);

module.exports = router;
