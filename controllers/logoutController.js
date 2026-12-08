const logoutUser = require("../services/logoutService");

const handleLogout = (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({
      success: false,
      message: "Refresh token is required",
    });
  }
  const result = logoutUser(refreshToken);
  if (result.success) {
    return res.status(200).json(result);
  } else {
    return res.status(401).json(result);
  }
};
module.exports = handleLogout;
