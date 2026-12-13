const mongoose = require("mongoose");

const toolSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      trim: true,
    },

    pricePerDay: {
      type: Number,
      required: true,
      min: 0.01,
    },

    images: {
      type: [String],
      default: [],
    },

    location: {
      type: String,
      trim: true,
      default: "",
    },

    condition: {
      type: String,
      enum: ["New", "Like New", "Good", "Fair"],
      default: "Good",
    },

    availabilityStatus: {
      type: String,
      enum: ["Available", "Rented", "Unavailable"],
      default: "Available",
    },

    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

const Tool = mongoose.model("Tool", toolSchema);

module.exports = Tool;
