const mongoose = require("mongoose");

const ProductSchema = new mongoose.Schema(
  {
    brand: {
      type: String,
      required: [true, "Brand name is required"],
      trim: true,
      index: true,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: [
          "Spare Parts",
          "Water Purifier",
          "Water Softener",
          "RO Plant",
          "Water Ionizer",
          "Water Dispenser",
          "Water Coler",
          "Carbon Filters"
        ],
        message: "{VALUE} is not a valid category",
      },
      index: true,
    },
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      minlength: [3, "Product name must be at least 3 characters"],
      maxlength: [200, "Product name cannot exceed 200 characters"],
    },
    color: {
      type: String,
      // required: [true, "Color is required"],
      trim: true,
    },
    stock: {
      type: Number,
      required: [true, "Stock quantity is required"],
      min: [0, "Stock cannot be negative"],
      default: 0,
    },
    warrantyPeriod: {
      type: Number,
      required: [true, "Warranty period is required"],
      min: [0, "Warranty period cannot be negative"],
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },
    discountPercent: {
      type: Number,
      default: 0,
      min: [0, "Discount percent cannot be negative"],
      max: [100, "Discount percent cannot exceed 100"],
    },
    material: {
      type: String,
      // required: [true, "Material is required"],
      trim: true,
    },
    images: {
      type: [String],
      validate: {
        validator: function (v) {
          return v && v.length > 0;
        },
        message: "At least one product image is required",
      },
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    offers: [
      {
        type: String,
        trim: true,
      },
    ],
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
   
    isFeatured: {
      type: Boolean,
      default: false,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "addedByModel", // 👈 Dynamic reference based on `addedByModel`
      required: false,
    },
    addedByModel: {
      type: String,
      required: false,
      enum: ["Admin", "Vendor","Manufacturer"], // 👈 restrict to allowed model names
    },
    receivedTo: {
      type: Date,
  },

    status: {
      type: String,
      enum: ["approved", "rejected","active","inactive", "pending"],
      default: "pending"
    }

  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for better query performance
ProductSchema.index({ brand: 1, category: 1 });
ProductSchema.index({ price: 1 });
ProductSchema.index({ rating: -1 });
ProductSchema.index({ createdAt: -1 });
ProductSchema.index({ name: "text", description: "text" });

// Virtual for stock status
ProductSchema.virtual("stockStatus").get(function () {
  if (this.stock === 0) return "Out of Stock";
  if (this.stock < 10) return "Low Stock";
  return "In Stock";
});

// Virtual for discounted price
ProductSchema.virtual("discountedPrice").get(function () {
  if (this.discountPercent > 0) {
    return Math.round(this.price - (this.price * this.discountPercent) / 100);
  }
  return this.price;
});

// Pre-save middleware to generate slug
ProductSchema.pre("save", function (next) {
  if (this.isModified("name")) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim();
  }
  next();
});

// Method to check if product is available
ProductSchema.methods.isAvailable = function () {
  return this.isActive && this.stock > 0;
};

// Static method to find products by category
ProductSchema.statics.findByCategory = function (category) {
  return this.find({ category, isActive: true }).sort({ createdAt: -1 });
};

// Static method to find featured products
ProductSchema.statics.findFeatured = function () {
  return this.find({ isFeatured: true, isActive: true }).limit(10);
};

module.exports = mongoose.model("Product", ProductSchema);