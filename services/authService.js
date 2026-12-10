const User = require("../models/User");
const bcrypt = require("bcrypt");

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

  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    return {
      success: false,
      message: "Email already exists",
    };
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    const newUser = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password: hashedPassword,
    });

    return {
      success: true,
      message: "User registered successfully",
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
      },
    };
  } catch (error) {
    if (error.code === 11000) {
      return {
        success: false,
        message: "Email already exists",
      };
    }

    throw error;
  }
};

module.exports = registerUser;
