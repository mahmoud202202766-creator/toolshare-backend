const refreshTokens = require("../data/refreshTokens");

const logoutUser = (token) => {
  if (typeof token !== "string" || !token.trim()) {
    return {
      success: false,
      message: "Refresh token is required",
    };
  }

  const index = refreshTokens.indexOf(token);

  if (index === -1) {
    return {
      success: false,
      message: "Invalid refresh token",
    };
  }

  refreshTokens.splice(index, 1);

  return {
    success: true,
    message: "Logout successful",
  };
};

module.exports = logoutUser;
