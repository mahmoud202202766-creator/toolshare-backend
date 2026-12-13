const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");
const bcrypt = require("bcrypt");
const crypto = require("crypto");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_AVATAR_LENGTH = 3 * 1024 * 1024;

const formatAuthUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  phone: user.phone || "",
  city: user.city || "",
  area: user.area || "",
  street: user.street || "",
  about: user.about || "",
  avatar: user.avatar || "",
  createdAt: user.createdAt,
});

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

  if (!EMAIL_PATTERN.test(normalizedEmail)) {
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
      user: formatAuthUser(newUser),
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

const updateUserProfile = async (userId, profileData) => {
  if (
    !profileData ||
    typeof profileData !== "object" ||
    Array.isArray(profileData)
  ) {
    return { success: false, status: 400, message: "Invalid profile data" };
  }

  const user = await User.findById(userId);

  if (!user) {
    return { success: false, status: 404, message: "User not found" };
  }

  if (profileData.name !== undefined) {
    if (typeof profileData.name !== "string" || !profileData.name.trim()) {
      return { success: false, status: 400, message: "Name is required" };
    }
    user.name = profileData.name.trim();
  }

  if (profileData.email !== undefined) {
    if (typeof profileData.email !== "string" || !profileData.email.trim()) {
      return { success: false, status: 400, message: "Email is required" };
    }
    const normalizedEmail = profileData.email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      return { success: false, status: 400, message: "Invalid email format" };
    }
    if (normalizedEmail !== user.email) {
      const existing = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });
      if (existing) {
        return {
          success: false,
          status: 409,
          message: "Email already exists",
        };
      }
      user.email = normalizedEmail;
    }
  }

  const optionalStringFields = ["phone", "city", "area", "street"];
  for (const field of optionalStringFields) {
    if (profileData[field] !== undefined) {
      if (typeof profileData[field] !== "string") {
        return {
          success: false,
          status: 400,
          message: `${field} must be a string`,
        };
      }
      user[field] = profileData[field].trim();
    }
  }

  if (profileData.about !== undefined) {
    if (typeof profileData.about !== "string") {
      return { success: false, status: 400, message: "About must be a string" };
    }
    const trimmedAbout = profileData.about.trim();
    if (trimmedAbout.length > 300) {
      return {
        success: false,
        status: 400,
        message: "About Me must be 300 characters or fewer",
      };
    }
    user.about = trimmedAbout;
  }

  if (profileData.avatar !== undefined) {
    if (typeof profileData.avatar !== "string") {
      return {
        success: false,
        status: 400,
        message: "Avatar must be a string",
      };
    }
    if (profileData.avatar.length > MAX_AVATAR_LENGTH) {
      return {
        success: false,
        status: 400,
        message: "Avatar image is too large",
      };
    }
    user.avatar = profileData.avatar;
  }

  await user.save();

  return {
    success: true,
    message: "Profile updated successfully",
    user: formatAuthUser(user),
  };
};

const requestPasswordReset = async (email) => {
  if (typeof email !== "string" || !email.trim()) {
    return { success: false, status: 400, message: "Email is required" };
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    return { success: false, status: 400, message: "Invalid email format" };
  }

  const user = await User.findOne({ email: normalizedEmail });

  if (user) {
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[Password Reset] Token generated for ${normalizedEmail}: ${rawToken}`,
      );
    }
  }

  return {
    success: true,
    message:
      "If an account exists for that email, password reset instructions have been sent.",
  };
};

const resetPassword = async (token, newPassword) => {
  if (typeof token !== "string" || !token.trim()) {
    return {
      success: false,
      status: 400,
      message: "Reset token is required",
    };
  }

  if (typeof newPassword !== "string" || newPassword.trim().length < 8) {
    return {
      success: false,
      status: 400,
      message: "Password must be at least 8 characters",
    };
  }

  const tokenHash = crypto
    .createHash("sha256")
    .update(token.trim())
    .digest("hex");

  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpires: { $gt: new Date() },
  }).select("+password +resetPasswordTokenHash +resetPasswordExpires");

  if (!user) {
    return {
      success: false,
      status: 400,
      message: "Invalid or expired password reset token",
    };
  }

  user.password = await bcrypt.hash(newPassword, 10);
  user.resetPasswordTokenHash = null;
  user.resetPasswordExpires = null;
  await user.save();

  await RefreshToken.deleteMany({ user: user._id });

  return {
    success: true,
    message: "Password has been reset successfully",
  };
};

module.exports = {
  registerUser,
  updateUserProfile,
  requestPasswordReset,
  resetPassword,
  formatAuthUser,
};
