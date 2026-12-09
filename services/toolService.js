const tools = require("../data/tools");

// Generate the next ID without reusing IDs after deletion.
let nextToolId =
  tools.reduce((maxId, tool) => Math.max(maxId, Number(tool.id) || 0), 0) + 1;

const createTool = (toolData, ownerId) => {
  const newTool = {
    id: nextToolId++,
    title: toolData.title.trim(),
    description: toolData.description.trim(),
    category: toolData.category.trim(),
    pricePerDay: toolData.pricePerDay,
    images: toolData.images ?? [],
    ownerId,
    isActive: true,
  };

  tools.push(newTool);

  return newTool;
};

const getAllTools = (
  search,
  category,
  minPrice,
  maxPrice,
  sort,
  page = 1,
  limit = 10,
) => {
  const result = tools.filter((tool) => {
    return (
      (!search || tool.title.toLowerCase().includes(search.toLowerCase())) &&
      (!category || tool.category.toLowerCase() === category.toLowerCase()) &&
      (minPrice === undefined || tool.pricePerDay >= Number(minPrice)) &&
      (maxPrice === undefined || tool.pricePerDay <= Number(maxPrice))
    );
  });

  if (sort === "asc") {
    result.sort((a, b) => a.pricePerDay - b.pricePerDay);
  } else if (sort === "desc") {
    result.sort((a, b) => b.pricePerDay - a.pricePerDay);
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

  const start = (currentPage - 1) * itemsPerPage;
  const end = start + itemsPerPage;

  return result.slice(start, end);
};

const getTool = (reqParams) => {
  const id = Number(reqParams.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return null;
  }

  return tools.find((tool) => tool.id === id) || null;
};

const getMyTools = (userId) => {
  return tools.filter((tool) => tool.ownerId === userId);
};

const updateTool = (toolId, userId, toolData) => {
  const id = Number(toolId);

  const tool = tools.find((item) => item.id === id);

  if (!tool) {
    return null;
  }

  if (tool.ownerId !== userId) {
    return false;
  }

  tool.title = toolData.title.trim();
  tool.description = toolData.description.trim();
  tool.category = toolData.category.trim();
  tool.pricePerDay = toolData.pricePerDay;
  tool.images = toolData.images ?? [];

  return tool;
};

const updateToolActive = (toolId, activeState, userId) => {
  const id = Number(toolId);

  const tool = tools.find((item) => item.id === id);

  if (!tool) {
    return null;
  }

  if (tool.ownerId !== userId) {
    return false;
  }

  tool.isActive = activeState;

  return tool;
};

const deleteTool = (toolId, userId) => {
  const id = Number(toolId);

  const index = tools.findIndex((tool) => tool.id === id);

  if (index === -1) {
    return null;
  }

  const tool = tools[index];

  if (tool.ownerId !== userId) {
    return false;
  }

  tools.splice(index, 1);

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
