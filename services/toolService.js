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

module.exports = { createTool };
