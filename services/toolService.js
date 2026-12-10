const mongoose = require("mongoose");
const Tool = require("../models/Tool");

const createTool = async (toolData, ownerId) => {
  const newTool = await Tool.create({
    title: toolData.title.trim(),
    description: toolData.description.trim(),
    category: toolData.category.trim(),
    pricePerDay: toolData.pricePerDay,
    images: toolData.images ?? [],
    ownerId,
    isActive: true,
  });

  return newTool;
};

const getAllTools = async (
  search,
  category,
  minPrice,
  maxPrice,
  sort,
  page = 1,
  limit = 10,
) => {
  const filter = {};

  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    filter.title = {
      $regex: escapedSearch,
      $options: "i",
    };
  }

  if (category) {
    filter.category = {
      $regex: `^${category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
      $options: "i",
    };
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.pricePerDay = {};

    if (minPrice !== undefined) {
      filter.pricePerDay.$gte = Number(minPrice);
    }

    if (maxPrice !== undefined) {
      filter.pricePerDay.$lte = Number(maxPrice);
    }
  }

  const currentPage = Number(page);
  const itemsPerPage = Number(limit);

  if (
    !Number.isSafeInteger(currentPage) ||
    !Number.isSafeInteger(itemsPerPage) ||
    currentPage < 1 ||
    itemsPerPage < 1
  ) {
    return [];
  }

  const sortOption = {};

  if (sort === "asc") {
    sortOption.pricePerDay = 1;
  } else if (sort === "desc") {
    sortOption.pricePerDay = -1;
  }

  const start = (currentPage - 1) * itemsPerPage;

  return await Tool.find(filter)
    .sort(sortOption)
    .skip(start)
    .limit(itemsPerPage);
};

const getTool = async (reqParams) => {
  const id = reqParams.id;

  if (!mongoose.isValidObjectId(id)) {
    return null;
  }

  return await Tool.findById(id);
};

const getMyTools = async (userId) => {
  return await Tool.find({
    ownerId: userId,
  });
};

const updateTool = async (toolId, userId, toolData) => {
  if (!mongoose.isValidObjectId(toolId)) {
    return null;
  }

  const tool = await Tool.findById(toolId);

  if (!tool) {
    return null;
  }

  if (tool.ownerId.toString() !== userId) {
    return false;
  }

  tool.title = toolData.title.trim();
  tool.description = toolData.description.trim();
  tool.category = toolData.category.trim();
  tool.pricePerDay = toolData.pricePerDay;
  tool.images = toolData.images ?? [];

  await tool.save();

  return tool;
};

const updateToolActive = async (toolId, activeState, userId) => {
  if (!mongoose.isValidObjectId(toolId)) {
    return null;
  }

  const tool = await Tool.findById(toolId);

  if (!tool) {
    return null;
  }

  if (tool.ownerId.toString() !== userId) {
    return false;
  }

  tool.isActive = activeState;

  await tool.save();

  return tool;
};

const deleteTool = async (toolId, userId) => {
  if (!mongoose.isValidObjectId(toolId)) {
    return null;
  }

  const tool = await Tool.findById(toolId);

  if (!tool) {
    return null;
  }

  if (tool.ownerId.toString() !== userId) {
    return false;
  }

  await Tool.deleteOne({
    _id: tool._id,
  });

  return tool;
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
