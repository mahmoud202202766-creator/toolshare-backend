const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const loginUser = async (userData) => {
  if (!userData || typeof userData !== "object" || Array.isArray(userData)) {
    return {
      success: false,
      message: "Invalid user data",
    };
  }

  const { email, password } = userData;

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password.trim()
  ) {
    return {
      success: false,
      message: "Email and password are required",
    };
  }

  if (!process.env.JWT_SECRET || !process.env.REFRESH_TOKEN_SECRET) {
    throw new Error("JWT secrets are not configured");
  }

  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await User.findOne({
    email: normalizedEmail,
  }).select("+password");

  if (!existingUser) {
    return {
      success: false,
      message: "Invalid email or password",
    };
  }

  const isMatch = await bcrypt.compare(password, existingUser.password);

  if (!isMatch) {
    return {
      success: false,
      message: "Invalid email or password",
    };
  }

  const userId = existingUser._id.toString();

  const accessToken = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "15m",
  });

  const refreshToken = jwt.sign(
    { id: userId },
    process.env.REFRESH_TOKEN_SECRET,
    { expiresIn: "7d" },
  );

  const tokenHash = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  await RefreshToken.create({
    tokenHash,
    user: existingUser._id,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  return {
    success: true,
    message: "Login successful",
    accessToken,
    refreshToken,
    user: {
      id: userId,
      name: existingUser.name,
      email: existingUser.email,
    },
  };
};

module.exports = loginUser;
