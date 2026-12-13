const {
  createBooking: createBookingService,
  getMyBookings: getMyBookingsService,
  getIncomingBookings: getIncomingBookingsService,
  updateBookingStatus: updateBookingStatusService,
  cancelBooking: cancelBookingService,
} = require("../services/bookingService");

const createBooking = async (req, res) => {
  try {
    const result = await createBookingService(req.body, req.user.id);

    if (result.error) {
      return res.status(result.status || 400).json({
        success: false,
        message: result.error,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Booking created successfully",
      booking: result.booking,
    });
  } catch (error) {
    console.error("Create booking error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const getMyBookings = async (req, res) => {
  try {
    const result = await getMyBookingsService(req.user.id);

    return res.status(200).json({
      success: true,
      bookings: result,
    });
  } catch (error) {
    console.error("Get my bookings error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const getIncomingBookings = async (req, res) => {
  try {
    const result = await getIncomingBookingsService(req.user.id);

    return res.status(200).json({
      success: true,
      bookings: result,
    });
  } catch (error) {
    console.error("Get incoming bookings error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const updateBookingStatus = async (req, res) => {
  try {
    const result = await updateBookingStatusService(
      req.params.id,
      req.user.id,
      req.body?.status,
    );

    if (result.error) {
      return res.status(result.status || 400).json({
        success: false,
        message: result.error,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Booking status updated successfully",
      booking: result.booking,
    });
  } catch (error) {
    console.error("Update booking status error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const cancelBooking = async (req, res) => {
  try {
    const result = await cancelBookingService(req.params.id, req.user.id);

    if (result.error) {
      return res.status(result.status || 400).json({
        success: false,
        message: result.error,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      booking: result.booking,
    });
  } catch (error) {
    console.error("Cancel booking error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getIncomingBookings,
  updateBookingStatus,
  cancelBooking,
};
