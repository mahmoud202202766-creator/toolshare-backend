const users = require("../data/users");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const refreshTokens = require("../data/refreshTokens");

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

  const existingUser = users.find((user) => user.email === normalizedEmail);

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

  const accessToken = jwt.sign(
    { id: existingUser.id },
    process.env.JWT_SECRET,
    { expiresIn: "15m" },
  );

  const refreshToken = jwt.sign(
    { id: existingUser.id },
    process.env.REFRESH_TOKEN_SECRET,
    { expiresIn: "7d" },
  );

  refreshTokens.push(refreshToken);

  return {
    success: true,
    message: "Login successful",
    accessToken,
    refreshToken,
    user: {
      id: existingUser.id,
      name: existingUser.name,
      email: existingUser.email,
    },
  };
};

module.exports = loginUser;
