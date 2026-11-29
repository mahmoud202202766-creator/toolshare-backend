const bookings = require("../data/bookings");
const tools = require("../data/tools");

const createBooking = (bookingData, renterId) => {
  const id = Number(bookingData.toolId);
  const tool = tools.find((tool) => tool.id === id);
  if (!tool) return null;
  if (!tool.isActive) return false;
  const ownerId = tool.ownerId;
  if (renterId === ownerId) return false;

  const start = new Date(bookingData.startDate);
  const end = new Date(bookingData.endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()))
    return false;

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
    id: bookings.length + 1,
    toolId: id,
    renterId: renterId,
    ownerId: ownerId,
    startDate: bookingData.startDate,
    endDate: bookingData.endDate,
    totalDays: totalDays,
    pricePerDay: tool.pricePerDay,
    totalPrice: tool.pricePerDay * totalDays,
    status: "pending",
    createdAt: new Date().toISOString(),
  };

  bookings.push(newBooking);
  return newBooking;
};

const getMyBookings = (renterId) => {
  const myBookings = bookings.filter(
    (booking) => booking.renterId === renterId,
  );
  return myBookings;
};

const getIncomingBookings = (userId) => {
  const incomingBookings = bookings.filter(
    (booking) => booking.ownerId === userId,
  );
  return incomingBookings;
};

const updateBookingStatus = (bookingId, userId, newStatus) => {
  const id = Number(bookingId);

  // Find booking
  const booking = bookings.find((booking) => booking.id === id);
  if (!booking) return null;

  // Check ownership
  if (booking.ownerId !== userId) return false;

  // Validate new status
  const allowedStatuses = ["accepted", "rejected", "completed"];
  if (!allowedStatuses.includes(newStatus)) return false;

  // Validate status transitions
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

  // Check overlapping bookings before accepting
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

  // Update booking status
  booking.status = newStatus;

  return booking;
};

const cancelBooking = (bookingId, renterId) => {
  const id = Number(bookingId);
  const booking = bookings.find((booking) => booking.id === id);
  if (!booking) return null;
  if (booking.renterId !== renterId) return false;
  if (booking.status !== "pending") return false;
  booking.status = "cancelled";
  return booking;
};
module.exports = {
  createBooking,
  getMyBookings,
  getIncomingBookings,
  updateBookingStatus,
  cancelBooking,
};
