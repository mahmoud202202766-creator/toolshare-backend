const jwt = require("jsonwebtoken");
const users = require("../data/users");
const refreshTokens = require("../data/refreshTokens");

const refreshAccessToken = (token) => {
  if (typeof token !== "string" || !token.trim()) {
    return {
      success: false,
      message: "Refresh token is required",
    };
  }

  if (!process.env.REFRESH_TOKEN_SECRET || !process.env.JWT_SECRET) {
    throw new Error("JWT secrets are not configured");
  }

  if (!refreshTokens.includes(token)) {
    return {
      success: false,
      message: "Invalid refresh token",
    };
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);
  } catch (error) {
    return {
      success: false,
      message: "Invalid or expired refresh token",
    };
  }

  if (!decoded || !decoded.id) {
    return {
      success: false,
      message: "Invalid refresh token payload",
    };
  }

  const user = users.find((user) => user.id === decoded.id);

  if (!user) {
    refreshTokens.splice(refreshTokens.indexOf(token), 1);

    return {
      success: false,
      message: "User not found",
    };
  }

  const newAccessToken = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
    expiresIn: "15m",
  });

  return {
    success: true,
    accessToken: newAccessToken,
  };
};

module.exports = refreshAccessToken;
