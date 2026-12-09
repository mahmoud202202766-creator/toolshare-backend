const {
  createTool: createToolService,
  getAllTools: getAllToolsService,
  getTool: getToolService,
  getMyTools: getMyToolsService,
  updateTool: updateToolService,
  updateToolActive: updateToolActiveService,
  deleteTool: deleteToolService,
} = require("../services/toolService");

const isValidToolData = (data) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return false;
  }

  return (
    typeof data.title === "string" &&
    !!data.title.trim() &&
    typeof data.description === "string" &&
    !!data.description.trim() &&
    typeof data.category === "string" &&
    !!data.category.trim() &&
    typeof data.pricePerDay === "number" &&
    Number.isFinite(data.pricePerDay) &&
    data.pricePerDay > 0 &&
    (data.images === undefined ||
      (Array.isArray(data.images) &&
        data.images.every((image) => typeof image === "string")))
  );
};

const createTool = (req, res) => {
  if (!isValidToolData(req.body)) {
    return res.status(400).json({
      success: false,
      message: "Invalid tool data",
    });
  }

  const newTool = createToolService(req.body, req.user.id);

  return res.status(201).json({
    success: true,
    message: "Tool created successfully",
    tool: newTool,
  });
};

const getAllTools = (req, res) => {
  const { minPrice, maxPrice, page, limit, search, category, sort } = req.query;

  const invalidPrice =
    (minPrice !== undefined &&
      (!Number.isFinite(Number(minPrice)) || Number(minPrice) <= 0)) ||
    (maxPrice !== undefined &&
      (!Number.isFinite(Number(maxPrice)) || Number(maxPrice) <= 0));

  const invalidPagination =
    (page !== undefined &&
      (!Number.isInteger(Number(page)) || Number(page) <= 0)) ||
    (limit !== undefined &&
      (!Number.isInteger(Number(limit)) || Number(limit) <= 0));

  const invalidFilters =
    (search !== undefined && typeof search !== "string") ||
    (category !== undefined && typeof category !== "string") ||
    (sort !== undefined && !["asc", "desc"].includes(sort));

  if (
    invalidPrice ||
    invalidPagination ||
    invalidFilters ||
    (minPrice !== undefined &&
      maxPrice !== undefined &&
      Number(minPrice) > Number(maxPrice))
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid query parameters",
    });
  }

  const result = getAllToolsService(
    search,
    category,
    minPrice,
    maxPrice,
    sort,
    page,
    limit,
  );

  return res.status(200).json({
    success: true,
    tools: result,
  });
};

const getTool = (req, res) => {
  const tool = getToolService(req.params);

  if (!tool) {
    return res.status(404).json({
      success: false,
      message: "Tool not found",
    });
  }

  return res.status(200).json({
    success: true,
    tool,
  });
};

const getMyTools = (req, res) => {
  const ownerTools = getMyToolsService(req.user.id);

  return res.status(200).json({
    success: true,
    ownerTools,
  });
};

const updateTool = (req, res) => {
  if (!isValidToolData(req.body)) {
    return res.status(400).json({
      success: false,
      message: "Invalid tool data",
    });
  }

  const updatedTool = updateToolService(req.params.id, req.user.id, req.body);

  if (updatedTool === null) {
    return res.status(404).json({
      success: false,
      message: "Tool not found",
    });
  }

  if (updatedTool === false) {
    return res.status(403).json({
      success: false,
      message: "You are not the owner of this tool",
    });
  }

  return res.status(200).json({
    success: true,
    tool: updatedTool,
  });
};

const updateToolActive = (req, res) => {
  if (!req.body || typeof req.body.isActive !== "boolean") {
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
      message: "Tool not found",
    });
  }

  if (tool === false) {
    return res.status(403).json({
      success: false,
      message: "You are not the owner of this tool",
    });
  }

  return res.status(200).json({
    success: true,
    tool,
  });
};

const deleteTool = (req, res) => {
  const deletedTool = deleteToolService(req.params.id, req.user.id);

  if (deletedTool === null) {
    return res.status(404).json({
      success: false,
      message: "Tool not found",
    });
  }

  if (deletedTool === false) {
    return res.status(403).json({
      success: false,
      message: "You are not the owner of this tool",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Tool deleted successfully",
    tool: deletedTool,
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
