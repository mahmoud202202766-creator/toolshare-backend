const express = require("express");
const router = express.Router();
const handleRegister = require("../controllers/authController.js");
const handleLogin = require("../controllers/loginController.js");

router.post("/register", handleRegister);
router.post("/login", handleLogin);
module.exports = router;
