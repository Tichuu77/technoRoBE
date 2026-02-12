const { default: mongoose } = require("mongoose");

const ProductReviewSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product reference is required"],
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer", // or "Customer"
      required: [true, "User reference is required"],
      index: true,
    },
    rating: {
      type: Number,
      required: [true, "Rating is required"],
      min: [1, "Rating must be at least 1"],
      max: [5, "Rating cannot exceed 5"],
    },
    title: {
      type: String,
      trim: true,
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    comment: {
      type: String,
      required: [true, "Review comment is required"],
      trim: true,
      minlength: [10, "Comment must be at least 10 characters"],
      maxlength: [1000, "Comment cannot exceed 1000 characters"],
    },
    images: [{
      type: String,
      trim: true,
    }],
  
    // Order reference for verified purchases
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
    },
    // Review status
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "approved",
    },


   
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound index to ensure one review per user per product
ProductReviewSchema.index({ product: 1, user: 1 }, { unique: true });
ProductReviewSchema.index({ status: 1, createdAt: -1 });
ProductReviewSchema.index({ rating: 1 });

// Virtual for time ago
ProductReviewSchema.virtual("timeAgo").get(function () {
  const diff = Date.now() - this.createdAt.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  return `${Math.floor(days / 365)} years ago`;
});

// Static method to calculate average rating
ProductReviewSchema.statics.calculateAverageRating = async function (productId) {
  const result = await this.aggregate([
    { $match: { product: productId, status: "approved" } },
    {
      $group: {
        _id: "$product",
        averageRating: { $avg: "$rating" },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  if (result.length > 0) {
    await mongoose.model("Product").findByIdAndUpdate(productId, {
      rating: Math.round(result[0].averageRating * 10) / 10, // Round to 1 decimal
      reviews: result[0].totalReviews,
    });
  } else {
    await mongoose.model("Product").findByIdAndUpdate(productId, {
      rating: 0,
      reviews: 0,
    });
  }
};

// Post save hook to update product rating
ProductReviewSchema.post("save", async function () {
  await this.constructor.calculateAverageRating(this.product);
});

// Post remove hook to update product rating
ProductReviewSchema.post("remove", async function () {
  await this.constructor.calculateAverageRating(this.product);
});
const ProductReview = mongoose.model("ProductReview", ProductReviewSchema);

module.exports = {  ProductReview };