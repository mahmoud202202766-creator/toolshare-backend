const users = require("../data/users");
const bcrypt = require("bcrypt");

const registerUser = async (userData) => {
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
  const hashedPassword = await bcrypt.hash(userData.password, 10);
  userData.password = hashedPassword;
  const id = users.length + 1;
  userData.id = id;
  users.push(userData);
  console.log(users);
  const { name, email } = userData;

  return {
    success: true,
    message: "User registered successfully",
    user: { id, name, email },
  };
};

module.exports = registerUser;
