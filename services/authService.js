const users = require("../data/users");
const bcrypt = require("bcrypt");

let nextUserId = users.reduce((maxId, user) => Math.max(maxId, user.id), 0) + 1;

const registerUser = async (userData) => {
  if (!userData || typeof userData !== "object" || Array.isArray(userData)) {
    return {
      success: false,
      message: "Invalid user data",
    };
  }

  const { name, email, password } = userData;

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !password.trim()
  ) {
    return {
      success: false,
      message: "All fields are required",
    };
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedName = name.trim();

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

  const hashedPassword = await bcrypt.hash(password, 10);

  const newUser = {
    id: nextUserId++,
    name: normalizedName,
    email: normalizedEmail,
    password: hashedPassword,
  };

  users.push(newUser);

  return {
    success: true,
    message: "User registered successfully",
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
    },
  };
};

module.exports = registerUser;
