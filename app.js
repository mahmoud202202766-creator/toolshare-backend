const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const toolRoutes = require("./routes/toolRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to ToolShare API",
  });
});

app.use("/auth", authRoutes);
app.use("/tools", toolRoutes);
app.use("/bookings", bookingRoutes);
module.exports = app;
