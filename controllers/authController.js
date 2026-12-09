const registerUser = require("../services/authService");

const handleRegister = async (req, res) => {
  try {
    const result = await registerUser(req.body);

    if (result.success) {
      return res.status(201).json(result);
    }

    const status = result.status || 400;

    return res.status(status).json(result);
  } catch (error) {
    console.error("Register controller error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = handleRegister;
