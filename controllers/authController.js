const registerUser = require("../services/authService");

const handleRegister = async (req, res) => {
  const result = await registerUser(req.body);
  if (result.success) {
    return res.status(201).json(result);
  } else {
    return res.status(409).json(result);
  }
};

module.exports = handleRegister;
