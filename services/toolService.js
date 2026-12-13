const mongoose = require("mongoose");
const Tool = require("../models/Tool");
const User = require("../models/User");
const Review = require("../models/Review");
const Booking = require("../models/Booking");

const VALID_CONDITIONS = ["New", "Like New", "Good", "Fair"];
const VALID_AVAILABILITY = ["Available", "Rented", "Unavailable"];

const toIsoDate = (value) => new Date(value).toISOString().slice(0, 10);

const normalizeAvailability = (toolData) => {
  if (VALID_AVAILABILITY.includes(toolData.availabilityStatus)) {
    return {
      availabilityStatus: toolData.availabilityStatus,
      isActive: toolData.availabilityStatus !== "Unavailable",
    };
  }
  if (typeof toolData.isActive === "boolean") {
    return {
      availabilityStatus: toolData.isActive ? "Available" : "Unavailable",
      isActive: toolData.isActive,
    };
  }
  return { availabilityStatus: "Available", isActive: true };
};

const enrichTools = async (rawTools) => {
  if (!rawTools || rawTools.length === 0) return [];

  const docs = rawTools.map((t) => (t.toObject ? t.toObject() : t));
  const toolIds = docs.map((t) => t._id);
  const ownerIds = Array.from(
    new Set(docs.map((t) => t.ownerId?.toString()).filter(Boolean)),
  ).map((id) => new mongoose.Types.ObjectId(id));

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const [
    owners,
    reviewStats,
    acceptedBookings,
    ownerToolsList,
    ownerCompletedCounts,
  ] = await Promise.all([
    User.find({ _id: { $in: ownerIds } })
      .select("name city area avatar createdAt")
      .lean(),
    Review.aggregate([
      { $match: { toolId: { $in: toolIds } } },
      {
        $group: {
          _id: "$toolId",
          avgRating: { $avg: "$rating" },
          count: { $sum: 1 },
        },
      },
    ]),
    Booking.find({
      toolId: { $in: toolIds },
      status: "accepted",
      endDate: { $gte: today },
    })
      .select("toolId startDate endDate")
      .sort({ startDate: 1 })
      .lean(),
    Tool.find({ ownerId: { $in: ownerIds } }).select("_id ownerId").lean(),
    Booking.aggregate([
      { $match: { ownerId: { $in: ownerIds }, status: "completed" } },
      { $group: { _id: "$ownerId", count: { $sum: 1 } } },
    ]),
  ]);

  const ownerMap = new Map(owners.map((u) => [u._id.toString(), u]));
  const reviewMap = new Map(
    reviewStats.map((r) => [
      r._id.toString(),
      {
        rating: Number((r.avgRating || 0).toFixed(1)),
        reviewsCount: r.count || 0,
      },
    ]),
  );

  const bookedRangesMap = new Map();
  for (const booking of acceptedBookings) {
    const key = booking.toolId.toString();
    const list = bookedRangesMap.get(key) || [];
    list.push({
      start: toIsoDate(booking.startDate),
      end: toIsoDate(booking.endDate),
    });
    bookedRangesMap.set(key, list);
  }

  const completedByOwner = new Map(
    ownerCompletedCounts.map((c) => [c._id.toString(), c.count || 0]),
  );

  const allOwnerToolIds = ownerToolsList.map((t) => t._id);
  const ownerReviewStats = allOwnerToolIds.length
    ? await Review.aggregate([
        { $match: { toolId: { $in: allOwnerToolIds } } },
        {
          $lookup: {
            from: "tools",
            localField: "toolId",
            foreignField: "_id",
            as: "toolDoc",
          },
        },
        { $unwind: "$toolDoc" },
        {
          $group: {
            _id: "$toolDoc.ownerId",
            avgRating: { $avg: "$rating" },
          },
        },
      ])
    : [];

  const ownerRatingMap = new Map(
    ownerReviewStats.map((r) => [
      r._id.toString(),
      Number((r.avgRating || 0).toFixed(1)),
    ]),
  );

  return docs.map((tool) => {
    const toolIdStr = tool._id.toString();
    const ownerIdStr = tool.ownerId?.toString() || "";
    const ownerDoc = ownerMap.get(ownerIdStr);
    const stats = reviewMap.get(toolIdStr) || { rating: 0, reviewsCount: 0 };
    const availabilityStatus =
      tool.availabilityStatus || (tool.isActive ? "Available" : "Unavailable");
    const ownerLocation = ownerDoc
      ? [ownerDoc.area, ownerDoc.city].filter(Boolean).join(", ")
      : "";

    return {
      ...tool,
      location: tool.location || ownerLocation || "",
      condition: tool.condition || "Good",
      availabilityStatus,
      isActive: availabilityStatus !== "Unavailable" && tool.isActive !== false,
      rating: stats.rating,
      reviewsCount: stats.reviewsCount,
      bookedRanges: bookedRangesMap.get(toolIdStr) || [],
      owner: ownerDoc
        ? {
            id: ownerDoc._id.toString(),
            name: ownerDoc.name,
            city: ownerDoc.city || "",
            area: ownerDoc.area || "",
            avatar: ownerDoc.avatar || "",
            createdAt: ownerDoc.createdAt,
            rentalsCount: completedByOwner.get(ownerIdStr) || 0,
            rating: ownerRatingMap.get(ownerIdStr) || stats.rating || 0,
          }
        : undefined,
    };
  });
};

const createTool = async (toolData, ownerId) => {
  const { availabilityStatus, isActive } = normalizeAvailability(toolData);
  const condition = VALID_CONDITIONS.includes(toolData.condition)
    ? toolData.condition
    : "Good";

  const newTool = await Tool.create({
    title: toolData.title.trim(),
    description: toolData.description.trim(),
    category: toolData.category.trim(),
    pricePerDay: toolData.pricePerDay,
    images: toolData.images ?? [],
    location: typeof toolData.location === "string" ? toolData.location.trim() : "",
    condition,
    availabilityStatus,
    ownerId,
    isActive,
  });

  const [enriched] = await enrichTools([newTool]);
  return enriched;
};

const getAllTools = async (
  search,
  category,
  minPrice,
  maxPrice,
  sort,
  page = 1,
  limit = 10,
  location,
  condition,
  startDate,
  endDate,
) => {
  const filter = {};

  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = { $regex: escapedSearch, $options: "i" };
    filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
  }

  if (category) {
    const categories = category
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    if (categories.length === 1) {
      filter.category = {
        $regex: `^${categories[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i",
      };
    } else if (categories.length > 1) {
      filter.category = {
        $in: categories.map(
          (c) =>
            new RegExp(`^${c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
        ),
      };
    }
  }

  if (location && location.trim()) {
    const escapedLoc = location.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.location = { $regex: escapedLoc, $options: "i" };
  }

  if (condition && condition.trim()) {
    const conditions = condition
      .split(",")
      .map((c) => c.trim())
      .filter((c) => VALID_CONDITIONS.includes(c));
    if (conditions.length > 0) {
      filter.condition = { $in: conditions };
    }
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

  if (startDate || endDate) {
    const start = new Date(startDate || endDate);
    const end = new Date(endDate || startDate);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
      const rangeEnd = end <= start ? new Date(start.getTime() + 86_400_000) : end;
      const conflictingToolIds = await Booking.distinct("toolId", {
        status: "accepted",
        startDate: { $lt: rangeEnd },
        endDate: { $gt: start },
      });
      if (conflictingToolIds.length > 0) {
        filter._id = { $nin: conflictingToolIds };
      }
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
  } else {
    sortOption.createdAt = -1;
  }

  const start = (currentPage - 1) * itemsPerPage;

  const tools = await Tool.find(filter)
    .sort(sortOption)
    .skip(start)
    .limit(itemsPerPage)
    .lean();

  return enrichTools(tools);
};

const getTool = async (reqParams) => {
  const id = reqParams.id;

  if (!mongoose.isValidObjectId(id)) {
    return null;
  }

  const tool = await Tool.findById(id).lean();
  if (!tool) return null;

  const [enriched] = await enrichTools([tool]);
  return enriched;
};

const getMyTools = async (userId) => {
  const tools = await Tool.find({
    ownerId: userId,
  })
    .sort({ createdAt: -1 })
    .lean();

  return enrichTools(tools);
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

  if (typeof toolData.location === "string") {
    tool.location = toolData.location.trim();
  }
  if (VALID_CONDITIONS.includes(toolData.condition)) {
    tool.condition = toolData.condition;
  }
  if (
    VALID_AVAILABILITY.includes(toolData.availabilityStatus) ||
    typeof toolData.isActive === "boolean"
  ) {
    const { availabilityStatus, isActive } = normalizeAvailability(toolData);
    tool.availabilityStatus = availabilityStatus;
    tool.isActive = isActive;
  }

  await tool.save();

  const [enriched] = await enrichTools([tool]);
  return enriched;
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
  tool.availabilityStatus = activeState
    ? tool.availabilityStatus === "Rented"
      ? "Rented"
      : "Available"
    : "Unavailable";

  await tool.save();

  const [enriched] = await enrichTools([tool]);
  return enriched;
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
