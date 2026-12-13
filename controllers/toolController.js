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
        data.images.every((image) => typeof image === "string"))) &&
    (data.location === undefined || typeof data.location === "string") &&
    (data.condition === undefined ||
      ["New", "Like New", "Good", "Fair"].includes(data.condition)) &&
    (data.availabilityStatus === undefined ||
      ["Available", "Rented", "Unavailable"].includes(data.availabilityStatus))
  );
};

const handleServerError = (res, error, message) => {
  console.error(message, error);

  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};

const createTool = async (req, res) => {
  try {
    if (!isValidToolData(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Invalid tool data",
      });
    }

    const newTool = await createToolService(req.body, req.user.id);

    return res.status(201).json({
      success: true,
      message: "Tool created successfully",
      tool: newTool,
    });
  } catch (error) {
    return handleServerError(res, error, "Create tool error:");
  }
};

const getAllTools = async (req, res) => {
  try {
    const {
      minPrice,
      maxPrice,
      page,
      limit,
      search,
      category,
      sort,
      location,
      condition,
      startDate,
      endDate,
    } = req.query;

    const invalidPrice =
      (minPrice !== undefined &&
        (!Number.isFinite(Number(minPrice)) || Number(minPrice) < 0)) ||
      (maxPrice !== undefined &&
        (!Number.isFinite(Number(maxPrice)) || Number(maxPrice) < 0));

    const invalidPagination =
      (page !== undefined &&
        (!Number.isInteger(Number(page)) || Number(page) <= 0)) ||
      (limit !== undefined &&
        (!Number.isInteger(Number(limit)) || Number(limit) <= 0));

    const invalidFilters =
      (search !== undefined && typeof search !== "string") ||
      (category !== undefined && typeof category !== "string") ||
      (location !== undefined && typeof location !== "string") ||
      (condition !== undefined && typeof condition !== "string") ||
      (startDate !== undefined && typeof startDate !== "string") ||
      (endDate !== undefined && typeof endDate !== "string") ||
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

    const result = await getAllToolsService(
      search,
      category,
      minPrice,
      maxPrice,
      sort,
      page,
      limit,
      location,
      condition,
      startDate,
      endDate,
    );

    return res.status(200).json({
      success: true,
      tools: result,
    });
  } catch (error) {
    return handleServerError(res, error, "Get all tools error:");
  }
};

const getTool = async (req, res) => {
  try {
    const tool = await getToolService(req.params);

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
  } catch (error) {
    return handleServerError(res, error, "Get tool error:");
  }
};

const getMyTools = async (req, res) => {
  try {
    const ownerTools = await getMyToolsService(req.user.id);

    return res.status(200).json({
      success: true,
      ownerTools,
    });
  } catch (error) {
    return handleServerError(res, error, "Get my tools error:");
  }
};

const updateTool = async (req, res) => {
  try {
    if (!isValidToolData(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Invalid tool data",
      });
    }

    const updatedTool = await updateToolService(
      req.params.id,
      req.user.id,
      req.body,
    );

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
  } catch (error) {
    return handleServerError(res, error, "Update tool error:");
  }
};

const updateToolActive = async (req, res) => {
  try {
    if (!req.body || typeof req.body.isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be a boolean",
      });
    }

    const tool = await updateToolActiveService(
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
  } catch (error) {
    return handleServerError(res, error, "Update tool active error:");
  }
};

const deleteTool = async (req, res) => {
  try {
    const deletedTool = await deleteToolService(req.params.id, req.user.id);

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
  } catch (error) {
    return handleServerError(res, error, "Delete tool error:");
  }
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
