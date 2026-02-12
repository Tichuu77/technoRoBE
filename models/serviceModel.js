const { months } = require("moment");
const mongoose = require("mongoose");

const ServiceSchema = new mongoose.Schema({
  category: {
    type: String,
    enum: ["Service", "AMC", "Repairing", "Installation", "Uninstallation", "System-checkup", "Water-quality-testing", "RO-InternalParts-repairing"],
    required: true,

  },
  name: { type: String, required: true },
  price: {
    type: String, required: true
  },
  warranty: {
    type: String,
  },
  //  discount  in percentage
  discount: {
    type: String,
  },

  rating: {
    type: Number,
    default: 0,
    min: [0, "Rating cannot be negative"],
    max: [5, "Rating cannot exceed 5"],
  },
  reviews: {
    type: Number,
    default: 0,
    min: [0, "Review count cannot be negative"],
  },
  status: {
    type: String,
    enum: ["active", "inActive"],
    default: "active"
  },
  description: {
    type: String,
  },
  includedItems: [String],

  planId: {
    type: String,
    unique: true,
    index: true
  },

  images: [{
    type: String,
  }]


}, { timestamps: true });

ServiceSchema.pre("save", function (next) {
  if (!this.planId && this.category === "AMC") {
    const namePart = this.name
      ?.toUpperCase()
      .replace(/\s+/g, "")
      .slice(0, 6); // GOLDAM

    const uniquePart = Date.now().toString().slice(-8);

    this.planId = `${namePart}${uniquePart}`;
  }
  next();
});
module.exports = mongoose.model("Service", ServiceSchema);
