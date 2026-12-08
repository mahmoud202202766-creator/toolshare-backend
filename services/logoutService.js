const refreshTokens = require("../data/refreshTokens");

const logoutUser = (token) => {
  const result = refreshTokens.includes(token);
  if (!result) {
    return {
      success: false,
      message: "Invalid refresh token",
    };
  }
  const index = refreshTokens.indexOf(token);
  refreshTokens.splice(index, 1);
  return {
    success: true,
    message: "Logout successful",
  };
};

module.exports = logoutUser;
