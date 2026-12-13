const express = require("express");
const router = express.Router();

const User = require("../models/User");
const { formatAuthUser } = require("../services/authService");

const {
  handleRegister,
  handleUpdateProfile,
  handleForgotPassword,
  handleResetPassword,
} = require("../controllers/authController");
const handleLogin = require("../controllers/loginController");
const { handleRefreshToken } = require("../controllers/refreshTokenController");
const handleLogout = require("../controllers/logoutController");

const verifyToken = require("../middleware/verifyToken");

router.post("/register", handleRegister);

router.post("/login", handleLogin);

router.post("/forgot-password", handleForgotPassword);

router.post("/reset-password", handleResetPassword);

// Get current authenticated user
router.get("/me", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      ...formatAuthUser(user),
    });
  } catch (error) {
    console.error("Get current user error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

router.put("/me", verifyToken, handleUpdateProfile);

router.post("/refresh", handleRefreshToken);

router.post("/logout", handleLogout);

module.exports = router;
