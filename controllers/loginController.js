const loginUser = require("../services/loginService");

const handleLogin = async (req, res) => {
  const result = await loginUser(req.body);
  if (result.success) {
    return res.status(200).json(result);
  } else {
    return res.status(401).json(result);
  }
};

module.exports = handleLogin;
