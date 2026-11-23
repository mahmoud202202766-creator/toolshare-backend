const users = require("../data/users");

const registerUser = (userData) => {
  const existingUser = users.find((user) => user.email === userData.email);
  if (existingUser) {
    return {
      success: false,
      message: "Email already exists",
    };
  }
  users.push(userData);
  const { name, email } = userData;

  return {
    success: true,
    message: "User registered successfully",
    user: { name, email },
  };
};

module.exports = registerUser;
