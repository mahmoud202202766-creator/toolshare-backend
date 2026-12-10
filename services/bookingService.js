
const mongoose = require("mongoose");

const Booking = require("../models/Booking");
const Tool = require("../models/Tool");
const Payment = require("../models/Payment");

const { createNotification } = require("./notificationService");

const isValidDate = (date) => {
  return !Number.isNaN(date.getTime());
};

const createBooking = async (bookingData, renterId) => {
  if (
    !bookingData ||
    typeof bookingData !== "object" ||
    Array.isArray(bookingData)
  ) {
    return false;
  }

  const { toolId, startDate, endDate } = bookingData;

  if (!mongoose.isValidObjectId(toolId)) {
    return false;
  }

  const tool = await Tool.findById(toolId);

  if (!tool) {
    return null;
  }

  if (!tool.isActive) {
    return false;
  }

  const ownerId = tool.ownerId;

  if (ownerId.toString() === renterId.toString()) {
    return false;
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (!isValidDate(start) || !isValidDate(end)) {
    return false;
  }

  const startDay = new Date(start);
  startDay.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (startDay < today) {
    return false;
  }

  if (end <= start) {
    return false;
  }

  const hasOverlap = await Booking.exists({
    toolId: tool._id,
    status: "accepted",
    startDate: { $lt: end },
    endDate: { $gt: start },
  });

  if (hasOverlap) {
    return false;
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
      newBooking._id.toString()
    );
  } catch (error) {
    console.error("Failed to create booking notification:", error);
  }

  return newBooking;
};

const getMyBookings = async (renterId) => {
  return Booking.find({ renterId }).sort({ createdAt: -1 });
};

const getIncomingBookings = async (userId) => {
  return Booking.find({ ownerId: userId }).sort({ createdAt: -1 });
};

const updateBookingStatus = async (bookingId, userId, newStatus) => {
  if (!mongoose.isValidObjectId(bookingId)) {
    return false;
  }

  const booking = await Booking.findById(bookingId);

  if (!booking) {
    return null;
  }

  if (booking.ownerId.toString() !== userId.toString()) {
    return false;
  }

  const allowedStatuses = ["accepted", "rejected", "completed"];

  if (!allowedStatuses.includes(newStatus)) {
    return false;
  }

  // Pending bookings can only be accepted or rejected.
  if (
    booking.status === "pending" &&
    newStatus !== "accepted" &&
    newStatus !== "rejected"
  ) {
    return false;
  }

  // Accepted bookings can only be completed.
  if (booking.status === "accepted" && newStatus !== "completed") {
    return false;
  }

  // Completion requires successful payment.
  if (booking.status === "accepted" && newStatus === "completed") {
    const payment = await Payment.findOne({
      bookingId: booking._id,
      status: "paid",
    });

    if (!payment) {
      return false;
    }

    // Completion is not allowed before the booking end date.
    if (booking.endDate > new Date()) {
      return false;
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
      return false;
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
      booking._id.toString()
    );
  } catch (error) {
    console.error("Failed to create booking notification:", error);
  }

  return booking;
};

const cancelBooking = async (bookingId, renterId) => {
  if (!mongoose.isValidObjectId(bookingId)) {
    return false;
  }

  const booking = await Booking.findById(bookingId);

  if (!booking) {
    return null;
  }

  if (booking.renterId.toString() !== renterId.toString()) {
    return false;
  }

  // Only pending bookings can be cancelled.
  if (booking.status !== "pending") {
    return false;
  }

  booking.status = "cancelled";

  await booking.save();

  try {
    await createNotification(
      booking.ownerId,
      "Booking Cancelled",
      "A renter has cancelled their booking request",
      "booking",
      booking._id.toString()
    );
  } catch (error) {
    console.error("Failed to create booking notification:", error);
  }

  return booking;
};

module.exports = {
  createBooking,
  getMyBookings,
  getIncomingBookings,
  updateBookingStatus,
  cancelBooking,
};
