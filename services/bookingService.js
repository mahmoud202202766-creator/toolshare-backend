const bookings = require("../data/bookings");
const tools = require("../data/tools");

const { createNotification } = require("./notificationService");

// Generate unique booking IDs.
let nextBookingId =
  bookings.reduce(
    (maxId, booking) => Math.max(maxId, Number(booking.id) || 0),
    0,
  ) + 1;

const isValidDate = (date) => {
  return !Number.isNaN(date.getTime());
};

const createBooking = (bookingData, renterId) => {
  const id = Number(bookingData.toolId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return false;
  }

  const tool = tools.find((tool) => tool.id === id);

  if (!tool) return null;
  if (!tool.isActive) return false;

  const ownerId = tool.ownerId;

  if (renterId === ownerId) return false;

  const start = new Date(bookingData.startDate);
  const end = new Date(bookingData.endDate);

  if (!isValidDate(start) || !isValidDate(end)) {
    return false;
  }

  const startDay = new Date(start);
  startDay.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (startDay < today) return false;
  if (end <= start) return false;

  const hasOverlap = bookings.some((booking) => {
    const oldStart = new Date(booking.startDate);
    const oldEnd = new Date(booking.endDate);

    return (
      booking.toolId === id &&
      booking.status === "accepted" &&
      start < oldEnd &&
      end > oldStart
    );
  });

  if (hasOverlap) return false;

  const totalDays = (end - start) / (1000 * 60 * 60 * 24);

  const newBooking = {
    id: nextBookingId++,
    toolId: id,
    renterId,
    ownerId,
    startDate: bookingData.startDate,
    endDate: bookingData.endDate,
    totalDays,
    pricePerDay: tool.pricePerDay,
    totalPrice: tool.pricePerDay * totalDays,
    status: "pending",
    createdAt: new Date().toISOString(),
  };

  bookings.push(newBooking);

  // Notification failure should not undo the booking.
  try {
    createNotification(
      ownerId,
      "New Booking",
      `You received a new booking request for ${tool.title}`,
      "booking",
      newBooking.id,
    );
  } catch (error) {
    console.error("Failed to create booking notification:", error);
  }

  return newBooking;
};

const getMyBookings = (renterId) => {
  return bookings.filter((booking) => booking.renterId === renterId);
};

const getIncomingBookings = (userId) => {
  return bookings.filter((booking) => booking.ownerId === userId);
};

const updateBookingStatus = (bookingId, userId, newStatus) => {
  const id = Number(bookingId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return false;
  }

  const booking = bookings.find((booking) => booking.id === id);

  if (!booking) return null;
  if (booking.ownerId !== userId) return false;

  const allowedStatuses = ["accepted", "rejected", "completed"];

  if (!allowedStatuses.includes(newStatus)) return false;

  if (
    booking.status === "pending" &&
    newStatus !== "accepted" &&
    newStatus !== "rejected"
  ) {
    return false;
  }

  if (booking.status === "accepted" && newStatus !== "completed") {
    return false;
  }

  // Check overlapping bookings before accepting.
  if (newStatus === "accepted") {
    const start = new Date(booking.startDate);
    const end = new Date(booking.endDate);

    const hasOverlap = bookings.some((otherBooking) => {
      const oldStart = new Date(otherBooking.startDate);
      const oldEnd = new Date(otherBooking.endDate);

      return (
        otherBooking.id !== booking.id &&
        otherBooking.toolId === booking.toolId &&
        otherBooking.status === "accepted" &&
        start < oldEnd &&
        end > oldStart
      );
    });

    if (hasOverlap) return false;
  }

  booking.status = newStatus;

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
    createNotification(
      booking.renterId,
      notification.title,
      notification.message,
      "booking",
      booking.id,
    );
  } catch (error) {
    console.error("Failed to create booking notification:", error);
  }

  return booking;
};

const cancelBooking = (bookingId, renterId) => {
  const id = Number(bookingId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return false;
  }

  const booking = bookings.find((booking) => booking.id === id);

  if (!booking) return null;
  if (booking.renterId !== renterId) return false;
  if (booking.status !== "pending") return false;

  booking.status = "cancelled";

  try {
    createNotification(
      booking.ownerId,
      "Booking Cancelled",
      "A renter has cancelled their booking request",
      "booking",
      booking.id,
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
