require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");

let dbConnection;

const connectDatabase = async () => {
  if (!dbConnection) {
    dbConnection = connectDB().catch((error) => {
      dbConnection = null;
      throw error;
    });
  }

  return dbConnection;
};

module.exports = async (req, res) => {
  try {
    await connectDatabase();
    return app(req, res);
  } catch (error) {
    console.error("Application startup failed:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
