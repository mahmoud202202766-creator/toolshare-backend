const express = require("express");
const users = require("../data/users");

const router = express.Router();

const handleRegister = require("../controllers/authController");
const handleLogin = require("../controllers/loginController");
const { handleRefreshToken } = require("../controllers/refreshTokenController");
const handleLogout = require("../controllers/logoutController");

const verifyToken = require("../middleware/verifyToken");

router.post("/register", handleRegister);

router.post("/login", handleLogin);

// Get current authenticated user
router.get("/me", verifyToken, (req, res) => {
  try {
    const user = users.find((item) => item.id === req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      id: user.id,
      name: user.name,
      email: user.email,
    });
  } catch (error) {
    console.error("Get current user error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

router.post("/refresh", handleRefreshToken);

router.post("/logout", handleLogout);

module.exports = router;
