const users = require("../data/users");
const bcrypt = require("bcrypt");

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

  return {
    success: true,
    message: "Login successful",
    user: {
      name: existingUser.name,
      email: existingUser.email,
    },
  };
};

module.exports = loginUser;
