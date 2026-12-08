const users = require("../data/users");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const refreshTokens = require("../data/refreshTokens");

const loginUser = async (userData) => {
  if (
    !userData.email ||
    !userData.email.trim() ||
    !userData.password ||
    !userData.password.trim()
  ) {
    return {
      success: false,
      message: "Email and password are required",
    };
  }
  const email = userData.email.trim().toLowerCase();
  const existingUser = users.find((user) => user.email === email);

  if (!existingUser) {
    return {
      success: false,
      message: "Invalid email or password",
    };
  }
  const isMatch = await bcrypt.compare(
    userData.password,
    existingUser.password,
  );

  if (!isMatch) {
    return {
      success: false,
      message: "Invalid email or password",
    };
  }
  const accessToken = jwt.sign(
    { id: existingUser.id },
    process.env.JWT_SECRET,
    {
      expiresIn: "15m",
    },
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
    accessToken: accessToken,
    refreshToken: refreshToken,
    user: {
      id: existingUser.id,
      name: existingUser.name,
      email: existingUser.email,
    },
  };
};

module.exports = loginUser;
