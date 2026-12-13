const {
  registerUser,
  updateUserProfile,
  requestPasswordReset,
  resetPassword,
} = require("../services/authService");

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

const handleUpdateProfile = async (req, res) => {
  try {
    const result = await updateUserProfile(req.user.id, req.body);

    if (result.success) {
      return res.status(200).json(result);
    }

    return res.status(result.status || 400).json(result);
  } catch (error) {
    console.error("Update profile controller error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const handleForgotPassword = async (req, res) => {
  try {
    const result = await requestPasswordReset(req.body?.email);

    if (result.success) {
      return res.status(200).json(result);
    }

    return res.status(result.status || 400).json(result);
  } catch (error) {
    console.error("Forgot password controller error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const handleResetPassword = async (req, res) => {
  try {
    const result = await resetPassword(req.body?.token, req.body?.password);

    if (result.success) {
      return res.status(200).json(result);
    }

    return res.status(result.status || 400).json(result);
  } catch (error) {
    console.error("Reset password controller error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  handleRegister,
  handleUpdateProfile,
  handleForgotPassword,
  handleResetPassword,
};
