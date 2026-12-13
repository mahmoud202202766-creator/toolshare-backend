const {
  getOwnerDashboard: getOwnerDashboardService,
} = require("../services/dashboardService");

const getOwnerDashboard = async (req, res) => {
  try {
    const result = await getOwnerDashboardService(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Dashboard retrieved successfully",
      dashboard: result,
    });
  } catch (error) {
    console.error("Get owner dashboard error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  getOwnerDashboard,
};
