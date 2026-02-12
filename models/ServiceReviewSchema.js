const { default: mongoose } = require("mongoose");

const ServiceReviewSchema = new mongoose.Schema(
    {
        service: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Service", // Reference to your Service model
            required: [true, "Service reference is required"],
            
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            required: [true, "User reference is required"],
            
        },
        // Overall rating
        rating: {
            type: Number,
            required: [true, "Overall rating is required"],
            min: [1, "Rating must be at least 1"],
            max: [5, "Rating cannot exceed 5"],
        },
        // Detailed ratings

        title: {
            type: String,
            trim: true,
            maxlength: [100, "Title cannot exceed 100 characters"],
        },
        comment: {
            type: String,
            required: [true, "Review comment is required"],
            trim: true,
            minlength: [20, "Comment must be at least 20 characters"],
            maxlength: [1500, "Comment cannot exceed 1500 characters"],
        },
        images: [{
            type: String,
            trim: true,
        }],
        // Service booking reference
        booking: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "LeadManagement",
        },

        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "approved",
        },

        // Would recommend


    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

// Compound index to ensure one review per user per service
ServiceReviewSchema.index({ service: 1, user: 1 }, { unique: true });
ServiceReviewSchema.index({ status: 1, createdAt: -1 });
ServiceReviewSchema.index({ rating: 1 });
// ServiceReviewSchema.index({ serviceProvider: 1 });

// Virtual for average detailed rating
ServiceReviewSchema.virtual("averageDetailedRating").get(function () {
    if (!this.ratings) return null;

    const ratings = Object.values(this.ratings).filter(r => r !== undefined);
    if (ratings.length === 0) return null;

    const sum = ratings.reduce((acc, val) => acc + val, 0);
    return Math.round((sum / ratings.length) * 10) / 10;
});

// Static method to calculate service ratings
ServiceReviewSchema.statics.calculateServiceRating = async function (serviceId) {
    const result = await this.aggregate([
        { $match: { service: serviceId, status: "approved" } },
        {
            $group: {
                _id: "$service",
                averageRating: { $avg: "$rating" },
                totalReviews: { $sum: 1 },
                // averageQuality: { $avg: "$ratings.quality" },
                // averageProfessionalism: { $avg: "$ratings.professionalism" },
                // averageTimeliness: { $avg: "$ratings.timeliness" },
                // averageCommunication: { $avg: "$ratings.communication" },
                // averageValue: { $avg: "$ratings.valueForMoney" },
                // recommendCount: {
                //     $sum: { $cond: [{ $eq: ["$wouldRecommend", true] }, 1, 0] },
                // },
            },
        },
    ]);

    if (result.length > 0) {
        const data = result[0];
        await mongoose.model("Service").findByIdAndUpdate(serviceId, {
            rating: Math.round(data.averageRating * 10) / 10,
            reviews: data.totalReviews,
            // recommendationRate: Math.round((data.recommendCount / data.totalReviews) * 100),
            // detailedRatings: {
            //     quality: Math.round(data.averageQuality * 10) / 10,
            //     professionalism: Math.round(data.averageProfessionalism * 10) / 10,
            //     timeliness: Math.round(data.averageTimeliness * 10) / 10,
            //     communication: Math.round(data.averageCommunication * 10) / 10,
            //     valueForMoney: Math.round(data.averageValue * 10) / 10,
            // },
        });
    }
};

// Post save hook
ServiceReviewSchema.post("save", async function () {
    await this.constructor.calculateServiceRating(this.service);
});

// Post remove hook
ServiceReviewSchema.post("remove", async function () {
    await this.constructor.calculateServiceRating(this.service);
});

// ============================================
// EXPORTS
// ============================================

const ServiceReview = mongoose.model("ServiceReview", ServiceReviewSchema);
module.exports = { ServiceReview };