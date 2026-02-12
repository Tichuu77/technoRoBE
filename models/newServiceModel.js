const mongoose = require("mongoose");

const ServiceSchema = new mongoose.Schema(
  {
    category: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "ServiceCategory",
    },

    name: {
      type: String,
      trim: true,
      maxlength: [100, "Name cannot exceed 100 characters"],
      required: true,
    },

    price: {
      type: Number,
      required: true,
      min: [0, "Price cannot be negative"],
    },

    // discount in percentage
    discount: {
      type: Number,
      min: [0, "Discount cannot be negative"],
      max: [100, "Discount cannot exceed 100"],
      default: 0,
    },

    description: {
      type: String,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },

    features: {
      type: [
        {
          type: String,
          maxlength: [100, "feature cannot exceed 100 characters"],
        },
      ],
    },

    images: [
      {
        type: String,
      },
    ],

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

ServiceSchema.index({ category: 1, name: 1 });
ServiceSchema.index({ price: 1 });
ServiceSchema.index({ discount: 1 });
ServiceSchema.index({ createdAt: 1 });

ServiceSchema.virtual("finalPrice").get(function () {
  return this.price - (this.price * this.discount) / 100;
});

module.exports = mongoose.model("NewService", ServiceSchema);
