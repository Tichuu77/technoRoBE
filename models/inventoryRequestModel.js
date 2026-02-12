
const mongoose =  require("mongoose")
const Product = require("../models/productModel")
const InventoryRequestSchema = new mongoose.Schema(
  {
    engineer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceEngineer",
      required: [true, "Engineer is required"],
      index: true,
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      index: true,
    },
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Item is required"],
      index: true,
    },
    quantityRequested: {
      type: Number,
      required: [true, "Quantity requested is required"],
      min: [1, "Quantity must be at least 1"],
    },
    quantityApproved: {
      type: Number,
      default: 0,
      min: [0, "Approved quantity cannot be negative"],
    },
    requestDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: ["pending", "approved", "rejected", "issued"],
        message: "{VALUE} is not a valid status",
      },
      default: "pending",
      lowercase: true,
      index: true,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [500, "Reason cannot exceed 500 characters"],
    },
    remarks: {
      type: String,
      trim: true,
      maxlength: [500, "Remarks cannot exceed 500 characters"],
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
    },
    approvedDate: {
      type: Date,
    },
    issueDate: {
      type: Date,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
      lowercase: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for better performance
InventoryRequestSchema.index({ status: 1, requestDate: -1 });
InventoryRequestSchema.index({ engineer: 1, status: 1 });
InventoryRequestSchema.index({ vendor: 1, status: 1 });

// Virtual for pending duration
InventoryRequestSchema.virtual("pendingDays").get(function () {
  if (this.status !== "pending") return 0;
  const today = new Date();
  const diff = Math.floor((today - this.requestDate) / (1000 * 60 * 60 * 24));
  return diff;
});

// Method to approve request
InventoryRequestSchema.methods.approve = async function (approvedBy, quantityApproved, remarks) {


  const product = await Product.findById(this.item);
  if (!product) {
    throw new Error("Product not found");
  }

  // Check stock availability
  if (product.stock < quantityApproved) {
    throw new Error(`Insufficient stock. Available: ${product.stock}`);
  }

  // Deduct stock
  product.stock -= quantityApproved;
  await product.save();


  this.status = "approved";
  this.quantityApproved = quantityApproved;
  this.approvedBy = approvedBy;
  this.approvedDate = new Date();
  if (remarks) this.remarks = remarks;
  return await this.save();
};

// Method to reject request
InventoryRequestSchema.methods.reject = async function (approvedBy, remarks) {
  this.status = "rejected";
  this.approvedBy = approvedBy;
  this.approvedDate = new Date();
  this.remarks = remarks;
  return await this.save();
};

// Method to issue items
InventoryRequestSchema.methods.issue = async function (remarks) {
  if (this.status !== "approved") {
    throw new Error("Only approved requests can be issued");
  }
  this.status = "issued";
  this.issueDate = new Date();
  if (remarks) this.remarks = remarks;
  return await this.save();
};

// Static method to find pending requests
InventoryRequestSchema.statics.findPending = function () {
  return this.find({ status: "pending" }).sort({ requestDate: 1 });
};

// Static method to find by engineer
InventoryRequestSchema.statics.findByEngineer = function (engineerId) {
  return this.find({ engineer: engineerId }).sort({ requestDate: -1 });
};

module.exports = mongoose.model("InventoryRequest", InventoryRequestSchema);