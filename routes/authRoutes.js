const express = require("express");
const users = require("../data/users");
const router = express.Router();
const handleRegister = require("../controllers/authController.js");
const handleLogin = require("../controllers/loginController.js");
const { handleRefreshToken } = require("../controllers/refreshTokenController");
const handleLogout = require("../controllers/logoutController.js");
const verifyToken = require("../middleware/verifyToken");

router.post("/register", handleRegister);
router.post("/login", handleLogin);
router.get("/me", verifyToken, (req, res) => {
  const user = users.find((user) => user.id === req.user.id);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: "User not found",
    });
  }

  res.status(200).json({
    success: true,
    id: user.id,
    name: user.name,
    email: user.email,
  });
});
router.post("/refresh", handleRefreshToken);
router.post("/logout", handleLogout);
module.exports = router;
