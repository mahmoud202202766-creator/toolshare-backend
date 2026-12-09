const loginUser = require("../services/loginService");

const handleLogin = async (req, res) => {
  try {
    const result = await loginUser(req.body);

    if (result.success) {
      return res.status(200).json(result);
    }

    const status = result.status || 401;

    return res.status(status).json(result);
  } catch (error) {
    console.error("Login controller error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = handleLogin;
