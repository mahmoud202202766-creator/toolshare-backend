const tools = require("../data/tools");
const createTool = (toolData, ownerId) => {
  const newTool = {
    id: tools.length + 1,
    title: toolData.title.trim(),
    description: toolData.description.trim(),
    category: toolData.category.trim(),
    pricePerDay: toolData.pricePerDay,
    images: toolData.images ?? [],
    ownerId: ownerId,
    isActive: true,
  };
  tools.push(newTool);

  return newTool;
};

const getAllTools = (search, category, minPrice, maxPrice) => {
  const result = tools.filter((tool) => {
    return (
      (!search || tool.title.toLowerCase().includes(search.toLowerCase())) &&
      (!category || tool.category.toLowerCase() === category.toLowerCase()) &&
      (!minPrice || tool.pricePerDay >= Number(minPrice)) &&
      (!maxPrice || tool.pricePerDay <= Number(maxPrice))
    );
  });
  return result;
};

const getTool = (reqParams) => {
  const id = Number(reqParams.id);
  const tool = tools.find((tool) => tool.id === id);
  return tool;
};

const getMyTools = (userId) => {
  const ownerTools = tools.filter((tool) => tool.ownerId === userId);
  return ownerTools;
};

const updateTool = (toolId, userId, toolData) => {
  const id = Number(toolId);
  const tool = tools.find((tool) => tool.id === id);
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
  const tool = tools.find((tool) => tool.id === id);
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
