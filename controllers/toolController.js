const tools = require("../data/tools");
const {
  createTool: createToolService,
  getAllTools: getAllToolsService,
  getTool: getToolService,
  getMyTools: getMyToolsService,
  updateTool: updateToolService,
  updateToolActive: updateToolActiveService,
  deleteTool: deleteToolService,
} = require("../services/toolService");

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

const getAllTools = (req, res) => {
  const { minPrice, maxPrice, page, limit } = req.query;

  if (
    (minPrice !== undefined &&
      (!Number.isFinite(Number(minPrice)) || Number(minPrice) <= 0)) ||
    (maxPrice !== undefined &&
      (!Number.isFinite(Number(maxPrice)) || Number(maxPrice) <= 0)) ||
    (page !== undefined &&
      (!Number.isInteger(Number(page)) || Number(page) <= 0)) ||
    (limit !== undefined &&
      (!Number.isInteger(Number(limit)) || Number(limit) <= 0))
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid query parameters",
    });
  }

  const tools = getAllToolsService(
    req.query.search,
    req.query.category,
    minPrice,
    maxPrice,
    req.query.sort,
    page,
    limit,
  );

  return res.status(200).json({
    success: true,
    tools: tools,
  });
};
const getTool = (req, res) => {
  const tool = getToolService(req.params);
  if (!tool) {
    return res.status(404).json({
      success: false,
      message: `tool not found`,
    });
  }
  return res.status(200).json({
    success: true,
    tool: tool,
  });
};

const getMyTools = (req, res) => {
  const ownerTools = getMyToolsService(req.user.id);
  return res.status(200).json({
    success: true,
    ownerTools: ownerTools,
  });
};

const updateTool = (req, res) => {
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

  const updatedTool = updateToolService(req.params.id, req.user.id, {
    title: req.body.title,
    description: req.body.description,
    category: req.body.category,
    pricePerDay: req.body.pricePerDay,
    images: req.body.images,
  });
  if (updatedTool === null) {
    return res.status(404).json({
      success: false,
      message: "tool not found",
    });
  }
  if (updatedTool === false) {
    return res.status(403).json({
      success: false,
      message: "tool not yours",
    });
  }
  return res.status(200).json({
    success: true,
    tool: updatedTool,
  });
};

const updateToolActive = (req, res) => {
  if (typeof req.body.isActive !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "isActive must be a boolean",
    });
  }
  const tool = updateToolActiveService(
    req.params.id,
    req.body.isActive,
    req.user.id,
  );

  if (tool === null) {
    return res.status(404).json({
      success: false,
      message: "tool not found",
    });
  }
  if (tool === false) {
    return res.status(403).json({
      success: false,
      message: "tool not yours",
    });
  }
  return res.status(200).json({
    success: true,
    tool: tool,
  });
};

const deleteTool = (req, res) => {
  const updatedTools = deleteToolService(req.params.id, req.user.id);
  if (updatedTools === null) {
    return res.status(404).json({
      success: false,
      message: "tool not found",
    });
  }
  if (updatedTools === false) {
    return res.status(403).json({
      success: false,
      message: "tool not yours",
    });
  }
  return res.status(200).json({
    success: true,
    tools: updatedTools,
  });
};
module.exports = {
  createTool,
  getAllTools,
  getTool,
  getMyTools,
  updateTool,
  updateToolActive,
  deleteTool,
};
