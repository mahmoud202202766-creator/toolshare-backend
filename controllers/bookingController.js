const {
  createBooking: createBookingService,
  getMyBookings: getMyBookingsService,
  getIncomingBookings: getIncomingBookingsService,
  updateBookingStatus: updateBookingStatusService,
  cancelBooking: cancelBookingService,
} = require("../services/bookingService");

const createBooking = (req, res) => {
  const result = createBookingService(req.body, req.user.id);

  if (result === null) {
    return res.status(404).json({
      success: false,
      message: "Tool not found",
    });
  }

  if (result === false) {
    return res.status(400).json({
      success: false,
      message: "Booking is invalid",
    });
  }

  return res.status(201).json({
    success: true,
    message: "Booking created successfully",
    booking: result,
  });
};

const getMyBookings = (req, res) => {
  const result = getMyBookingsService(req.user.id);
  return res.status(200).json({
    success: true,
    bookings: result,
  });
};

const getIncomingBookings = (req, res) => {
  const result = getIncomingBookingsService(req.user.id);
  res.status(200).json({
    success: true,
    bookings: result,
  });
};

const updateBookingStatus = (req, res) => {
  const result = updateBookingStatusService(
    req.params.id,
    req.user.id,
    req.body.status,
  );

  if (result === null) {
    return res.status(404).json({
      success: false,
      message: "booking not found",
    });
  }

  if (result === false) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking status or transition",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Booking status updated successfully",
    booking: result,
  });
};

const cancelBooking = (req, res) => {
  const result = cancelBookingService(req.params.id, req.user.id);

  if (result === null) {
    return res.status(404).json({
      success: false,
      message: "booking not found",
    });
  }

  if (result === false) {
    return res.status(400).json({
      success: false,
      message: "Booking cannot be cancelled",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    booking: result,
  });
};
module.exports = {
  createBooking,
  getMyBookings,
  getIncomingBookings,
  updateBookingStatus,
  cancelBooking,
};
