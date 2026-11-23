const registerUser = require("../services/authService");

const handleRegister = (req, res) => {
  const result = registerUser(req.body);
  if (result.success) {
    return res.status(201).json(result);
  } else {
    return res.status(409).json(result);
  }
};

module.exports = handleRegister;
