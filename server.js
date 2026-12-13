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

const handler = async (req, res) => {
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

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  connectDatabase()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`ToolShare API server listening on port ${PORT}`);
      });
    })
    .catch((error) => {
      console.error("Failed to start server:", error);
      process.exit(1);
    });
}

module.exports = handler;
