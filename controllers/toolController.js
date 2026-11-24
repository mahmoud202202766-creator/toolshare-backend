const { createTool: createToolService } = require("../services/toolService");

const createTool = (req, res) => {
  if (
    typeof req.body.title !== "string" ||
    !req.body.title.trim() ||
    typeof req.body.description !== "string" ||
    !req.body.description.trim() ||
    typeof req.body.category !== "string" ||
    !req.body.category.trim() ||
    !Number.isFinite(req.body.pricePerDay) ||
    req.body.pricePerDay <= 0 ||
    (req.body.images !== undefined &&
      (!Array.isArray(req.body.images) ||
        !req.body.images.every((image) => typeof image === "string")))
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid tool data",
    });
  }

  const newTool = createToolService(req.body, req.user.id);

  res.status(201).json({
    success: true,
    message: "Tool created successfully",
    tool: newTool,
  });
};

module.exports = { createTool };
