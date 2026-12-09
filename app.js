const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const toolRoutes = require("./routes/toolRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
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
app.use("/reviews", reviewRoutes);
app.use("/owner/dashboard", dashboardRoutes);
app.use("/notifications", notificationRoutes);
app.use("/payments", paymentRoutes);
module.exports = app;
