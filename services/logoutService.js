const crypto = require("crypto");
const RefreshToken = require("../models/RefreshToken");

const logoutUser = async (token) => {
  if (typeof token !== "string" || !token.trim()) {
    return {
      success: false,
      message: "Refresh token is required",
    };
  }

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const deletedToken = await RefreshToken.findOneAndDelete({
    tokenHash,
  });

  if (!deletedToken) {
    return {
      success: false,
      message: "Invalid refresh token",
    };
  }

  return {
    success: true,
    message: "Logout successful",
  };
};

module.exports = logoutUser;
