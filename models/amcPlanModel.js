const mongoose = require("mongoose");

const AMCPlanSchema = new mongoose.Schema({
 
  name: { 
    type: String,
     trim: true, 
     maxlength: [100, "Name cannot exceed 100 characters"], 
     required: true 
    },

  price: {
    type: Number,
    required: true,
    min: [0, "Price cannot be negative"],
  },

  duration: {
  type: Number,
  required: true,
  enum:{
    values: [90, 180, 275, 365, 730],
  }
},

  // discount in percentage
  discount: {
    type: Number,
    min: [0, "Discount cannot be negative"],
    max: [100, "Discount cannot exceed 100"],
    default: 0
  },

  description: {
    type: [String],
    maxlength: [500, "Description cannot exceed 1000 characters"],
  },

  features: {
    type: [{
      type: [String],
      maxlength: [100, "feature cannot exceed 100 characters"],
    }],
  },

  images: [{
    type: [String],
    default:[]
  }],

  isDeleted: {
    type: Boolean,
    default: false,
  },

}, { timestamps: true });


AMCPlanSchema.index({ category: 1, name: 1 }, { unique: true });
AMCPlanSchema.index({price: 1});
AMCPlanSchema.index({discount: 1});
AMCPlanSchema.index({createdAt: 1});

AMCPlanSchema.virtual("finalPrice").get(function () {
  return this.price - (this.price * this.discount) / 100;
});

module.exports = mongoose.model("AMCPlan", AMCPlanSchema);
