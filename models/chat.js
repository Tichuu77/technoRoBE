const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema(
  {
    participants: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, required: true },
        userType: {
          type: String,
          enum: ["admin", "vendor", "engineer", "manufacturer", "customer"],
          required: true,
        },
      },
    ],

    lastMessage: { type: String },

    unreadCounts: {
      type: Map,
      of: Number,
      default: {},
    },

  },
  { timestamps: true }
);

module.exports = mongoose.model("Chat", chatSchema);
