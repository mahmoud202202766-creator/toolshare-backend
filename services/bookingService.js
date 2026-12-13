const mongoose = require("mongoose");

const Booking = require("../models/Booking");
const Tool = require("../models/Tool");
const User = require("../models/User");
const Payment = require("../models/Payment");

const { createNotification } = require("./notificationService");

const isValidDate = (date) => {
  return !Number.isNaN(date.getTime());
};

const enrichBookings = async (rawBookings) => {
  if (!rawBookings || rawBookings.length === 0) return [];

  const docs = rawBookings.map((b) => (b.toObject ? b.toObject() : b));
  const bookingIds = docs.map((b) => b._id);
  const toolIds = Array.from(
    new Set(docs.map((b) => b.toolId?.toString()).filter(Boolean)),
  ).map((id) => new mongoose.Types.ObjectId(id));
  const userIds = Array.from(
    new Set(
      docs
        .flatMap((b) => [b.renterId?.toString(), b.ownerId?.toString()])
        .filter(Boolean),
    ),
  ).map((id) => new mongoose.Types.ObjectId(id));

  const [paidPayments, tools, users] = await Promise.all([
    Payment.find({ bookingId: { $in: bookingIds }, status: "paid" })
      .select("bookingId")
      .lean(),
    Tool.find({ _id: { $in: toolIds } })
      .select("title category images location pricePerDay")
      .lean(),
    User.find({ _id: { $in: userIds } })
      .select("name city area")
      .lean(),
  ]);

  const paidBookingIds = new Set(
    paidPayments.map((payment) => payment.bookingId.toString()),
  );
  const toolMap = new Map(tools.map((t) => [t._id.toString(), t]));
  const userMap = new Map(users.map((u) => [u._id.toString(), u]));

  return docs.map((booking) => {
    const tool = toolMap.get(booking.toolId?.toString() || "");
    const renter = userMap.get(booking.renterId?.toString() || "");
    const owner = userMap.get(booking.ownerId?.toString() || "");
    const ownerLocation = owner
      ? [owner.area, owner.city].filter(Boolean).join(", ")
      : "";

    return {
      ...booking,
      paymentStatus: paidBookingIds.has(booking._id.toString())
        ? "paid"
        : "unpaid",
      renterName: renter?.name || "ToolShare member",
      ownerName: owner?.name || "ToolShare member",
      tool: tool
        ? {
            _id: tool._id.toString(),
            title: tool.title,
            category: tool.category,
            images: tool.images || [],
            location: tool.location || ownerLocation || "",
            pricePerDay: tool.pricePerDay,
          }
        : undefined,
    };
  });
};

const createBooking = async (bookingData, renterId) => {
  if (
    !bookingData ||
    typeof bookingData !== "object" ||
    Array.isArray(bookingData)
  ) {
    return { error: "Invalid booking request data", status: 400 };
  }

  const { toolId, startDate, endDate } = bookingData;

  if (!mongoose.isValidObjectId(toolId)) {
    return { error: "Invalid tool ID", status: 400 };
  }

  const tool = await Tool.findById(toolId);

  if (!tool) {
    return { error: "Tool not found", status: 404 };
  }

  if (!tool.isActive || tool.availabilityStatus === "Unavailable") {
    return { error: "This tool is currently unavailable for booking", status: 400 };
  }

  const ownerId = tool.ownerId;

  if (ownerId.toString() === renterId.toString()) {
    return { error: "You cannot book your own tool", status: 400 };
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (!isValidDate(start) || !isValidDate(end)) {
    return { error: "Please provide valid start and end dates", status: 400 };
  }

  const startDay = new Date(start);
  startDay.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (startDay < today) {
    return { error: "Start date cannot be in the past", status: 400 };
  }

  if (end <= start) {
    return { error: "End date must be after start date", status: 400 };
  }

  const hasOverlap = await Booking.exists({
    toolId: tool._id,
    status: "accepted",
    startDate: { $lt: end },
    endDate: { $gt: start },
  });

  if (hasOverlap) {
    return {
      error: "Selected dates overlap with an already accepted booking",
      status: 400,
    };
  }

  const totalDays = (end - start) / (1000 * 60 * 60 * 24);

  const newBooking = await Booking.create({
    toolId: tool._id,
    renterId,
    ownerId,
    startDate: start,
    endDate: end,
    totalDays,
    pricePerDay: tool.pricePerDay,
    totalPrice: tool.pricePerDay * totalDays,
    status: "pending",
  });

  try {
    await createNotification(
      ownerId,
      "New Booking",
      `You received a new booking request for ${tool.title}`,
      "booking",
      newBooking._id.toString(),
    );
  } catch (error) {
    console.error("Failed to create booking notification:", error);
  }

  const [enriched] = await enrichBookings([newBooking]);
  return { booking: enriched };
};

const getMyBookings = async (renterId) => {
  const bookings = await Booking.find({ renterId })
    .sort({ createdAt: -1 })
    .lean();
  return enrichBookings(bookings);
};

const getIncomingBookings = async (userId) => {
  const bookings = await Booking.find({ ownerId: userId })
    .sort({ createdAt: -1 })
    .lean();
  return enrichBookings(bookings);
};

const updateBookingStatus = async (bookingId, userId, newStatus) => {
  if (!mongoose.isValidObjectId(bookingId)) {
    return { error: "Invalid booking ID", status: 400 };
  }

  const booking = await Booking.findById(bookingId);

  if (!booking) {
    return { error: "Booking not found", status: 404 };
  }

  if (booking.ownerId.toString() !== userId.toString()) {
    return {
      error: "Only the tool owner can update this booking",
      status: 403,
    };
  }

  const allowedStatuses = ["accepted", "rejected", "completed"];

  if (!allowedStatuses.includes(newStatus)) {
    return { error: "Invalid booking status", status: 400 };
  }

  // Pending bookings can only be accepted or rejected.
  if (
    booking.status === "pending" &&
    newStatus !== "accepted" &&
    newStatus !== "rejected"
  ) {
    return {
      error: "Pending bookings can only be accepted or rejected",
      status: 400,
    };
  }

  // Accepted bookings can only be completed.
  if (booking.status === "accepted" && newStatus !== "completed") {
    return {
      error: "Accepted bookings can only be marked as completed",
      status: 400,
    };
  }

  if (booking.status !== "pending" && booking.status !== "accepted") {
    return {
      error: `Bookings with status "${booking.status}" cannot be updated`,
      status: 400,
    };
  }

  // Completion requires successful payment.
  if (booking.status === "accepted" && newStatus === "completed") {
    const payment = await Payment.findOne({
      bookingId: booking._id,
      status: "paid",
    });

    if (!payment) {
      return {
        error: "Booking must be paid before it can be marked as completed",
        status: 400,
      };
    }

    // Completion is not allowed before the booking end date.
    if (booking.endDate > new Date()) {
      return {
        error: "Booking cannot be completed before the rental end date",
        status: 400,
      };
    }
  }

  // Check overlapping bookings before accepting.
  if (newStatus === "accepted") {
    const hasOverlap = await Booking.exists({
      _id: { $ne: booking._id },
      toolId: booking.toolId,
      status: "accepted",
      startDate: { $lt: booking.endDate },
      endDate: { $gt: booking.startDate },
    });

    if (hasOverlap) {
      return {
        error: "Cannot accept: these dates overlap with another accepted booking",
        status: 400,
      };
    }
  }

  booking.status = newStatus;

  await booking.save();

  const notificationMessages = {
    accepted: {
      title: "Booking Accepted",
      message: "Your booking request has been accepted",
    },
    rejected: {
      title: "Booking Rejected",
      message: "Your booking request has been rejected",
    },
    completed: {
      title: "Booking Completed",
      message: "Your booking has been completed",
    },
  };

  const notification = notificationMessages[newStatus];

  try {
    await createNotification(
      booking.renterId,
      notification.title,
      notification.message,
      "booking",
      booking._id.toString(),
    );
  } catch (error) {
    console.error("Failed to create booking notification:", error);
  }

  const [enriched] = await enrichBookings([booking]);
  return { booking: enriched };
};

const cancelBooking = async (bookingId, renterId) => {
  if (!mongoose.isValidObjectId(bookingId)) {
    return { error: "Invalid booking ID", status: 400 };
  }

  const booking = await Booking.findById(bookingId);

  if (!booking) {
    return { error: "Booking not found", status: 404 };
  }

  if (booking.renterId.toString() !== renterId.toString()) {
    return {
      error: "Only the renter can cancel this booking",
      status: 403,
    };
  }

  // Only pending bookings can be cancelled.
  if (booking.status !== "pending") {
    return {
      error: "Only pending bookings can be cancelled",
      status: 400,
    };
  }

  booking.status = "cancelled";

  await booking.save();

  try {
    await createNotification(
      booking.ownerId,
      "Booking Cancelled",
      "A renter has cancelled their booking request",
      "booking",
      booking._id.toString(),
    );
  } catch (error) {
    console.error("Failed to create booking notification:", error);
  }

  const [enriched] = await enrichBookings([booking]);
  return { booking: enriched };
};

module.exports = {
  createBooking,
  getMyBookings,
  getIncomingBookings,
  updateBookingStatus,
  cancelBooking,
};
