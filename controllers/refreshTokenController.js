const refreshAccessToken = require("../services/refreshTokenService");

const handleRefreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken || typeof refreshToken !== "string") {
      return res.status(400).json({
        success: false,
        message: "Valid refresh token is required",
      });
    }

    const result = await refreshAccessToken(refreshToken);

    if (result.success) {
      return res.status(200).json(result);
    }

    return res.status(result.status || 401).json(result);
  } catch (error) {
    console.error("Refresh token controller error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = { handleRefreshToken };
