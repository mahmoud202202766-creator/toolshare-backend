const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");
const mongoose = require("mongoose");

const refreshAccessToken = async (token) => {
  if (typeof token !== "string" || !token.trim()) {
    return {
      success: false,
      message: "Refresh token is required",
    };
  }

  if (!process.env.REFRESH_TOKEN_SECRET || !process.env.JWT_SECRET) {
    throw new Error("JWT secrets are not configured");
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

  if (!decoded || !decoded.id || !mongoose.isValidObjectId(decoded.id)) {
    return {
      success: false,
      message: "Invalid refresh token payload",
    };
  }

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const storedToken = await RefreshToken.findOne({
    tokenHash,
    user: decoded.id,
    expiresAt: { $gt: new Date() },
  });

  if (!storedToken) {
    return {
      success: false,
      message: "Invalid refresh token",
    };
  }

  const user = await User.findById(decoded.id);

  if (!user) {
    await RefreshToken.deleteOne({ _id: storedToken._id });

    return {
      success: false,
      message: "User not found",
    };
  }

  const newAccessToken = jwt.sign(
    { id: user._id.toString() },
    process.env.JWT_SECRET,
    { expiresIn: "15m" },
  );

  return {
    success: true,
    accessToken: newAccessToken,
  };
};

module.exports = refreshAccessToken;
