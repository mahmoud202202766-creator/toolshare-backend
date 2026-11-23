const users = require("../data/users");

const registerUser = (userData) => {
  if (
    !userData.name ||
    !userData.name.trim() ||
    !userData.email ||
    !userData.email.trim() ||
    !userData.password ||
    !userData.password.trim()
  ) {
    return {
      success: false,
      message: "All fields are required",
    };
  }

  const normalizedEmail = userData.email.trim().toLowerCase();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(normalizedEmail)) {
    return {
      success: false,
      message: "Invalid email format",
    };
  }
  const existingUser = users.find((user) => user.email === normalizedEmail);
  if (existingUser) {
    return {
      success: false,
      message: "Email already exists",
    };
  }
  userData.email = normalizedEmail;
  users.push(userData);
  const { name, email } = userData;

  return {
    success: true,
    message: "User registered successfully",
    user: { name, email },
  };
};

module.exports = registerUser;
