const jwt = require("jsonwebtoken");
const refreshTokens = require("../data/refreshTokens");

const refreshAccessToken = (token) => {
  const result = refreshTokens.includes(token);
  if (!result) {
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
  const newAccessToken = jwt.sign({ id: decoded.id }, process.env.JWT_SECRET, {
    expiresIn: "15m",
  });

  return {
    success: true,
    accessToken: newAccessToken,
  };
};
module.exports = refreshAccessToken;
