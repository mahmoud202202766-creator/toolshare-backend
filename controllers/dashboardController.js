const {
  getOwnerDashboard: getOwnerDashboardService,
} = require("../services/dashboardService");

const getOwnerDashboard = (req, res) => {
  const result = getOwnerDashboardService(req.user.id);
  return res.status(200).json({
    success: true,
    message: "Dashboard retrieved successfully",
    dashboard: result,
  });
};

module.exports = {
  getOwnerDashboard,
};
