
const { string } = require("joi");
const mongoose = require("mongoose")

const LeadManagementSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: [true, "Service reference is required"],
      index: true,
    },
    orderId: {
      type: String,
      required: true,
      unique: true,
      default: () => `ORD-${Date.now()}`,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: [true, "Customer reference is required"],
      index: true,
    },

    customerContact: {
      type: String,
      required: [true, "customer contact no required"]
    },
    customerAddress: {
      type: String,
      required: [true, "customer address required"]
    }
    ,
    serviceDate: {
      type: Date,
    },
    serviceTime: {
      type: String,
    },
    orderStatus: {
      type: String,
      enum: {
        values: ["new", "pending", "confirmed", "progress", "accepted", "cancelled", "completed", "rejected"],
        message: "{VALUE} is not a valid status",
      },
      default: "pending",
      index: true,
    },
    assignedVendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      default: null,
      index: true,
    },
    assignedEngineerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceEngineer",
      default: null,
      index: true,
    },

    // Acceptance tracking - who accepted/rejected the lead
    acceptance: {
      // Engineer acceptance
      engineer: {
        isAccepted: {
          type: Boolean,
          default: null, // null = not responded, true = accepted, false = rejected
        },
        respondedAt: {
          type: Date,
        },
        remarks: {
          type: String,
          trim: true,
          maxlength: [500, "Remarks cannot exceed 500 characters"],
        },
      },
      // Vendor acceptance
      vendor: {
        isAccepted: {
          type: Boolean,
          default: null,
        },
        respondedAt: {
          type: Date,
        },
        remarks: {
          type: String,
          trim: true,
          maxlength: [500, "Remarks cannot exceed 500 characters"],
        },
      },
      // Admin override
      admin: {
        overridden: {
          type: Boolean,
          default: false,
        },
        overriddenBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Admin",
        },
        overriddenAt: {
          type: Date,
        },
        remarks: {
          type: String,
          trim: true,
        },
      },
    },

    // Overall acceptance status (computed based on engineer and vendor responses)
    isAccepted: {
      type: Boolean,
      default: false,
    },

    // Priority level
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },

    signature: {
      type: String
    },
    feedback: {
      type: String
    },
    remarks: {
      type: String,
      trim: true,
      maxlength: [500, "Remarks cannot exceed 500 characters"],
    },


    statusHistory: [{
      status: String,
      timestamp: {
        type: Date,
        default: Date.now
      },
      updatedBy: {
        type: String,
        enum: ['Vendor', 'Admin', "Customer", "ServiceEngineer"]
      },
      updatedById: mongoose.Schema.Types.ObjectId,
      note: String
    }],

    subtotal: {
      type: Number,
      required: true,
      default: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      default: 0,
    },
    plateformFess: {
      type: String,
      default: 0,
    },
    taxesAndFees: {
      type: Number,
      default: 0,
    },



    payment: {
      method: {
        type: String,
        enum: ['COD', 'Online', 'UPI', 'Card', 'Wallet'],
        required: true
      },
      status: {
        type: String,
        enum: ['Pending', 'Completed', 'Failed', 'Refunded', 'Partially Refunded'],
        default: 'Pending',
        index: true
      },
      transactionId: String,
      paidAt: Date,
      paymentGateway: String,

      // ========== RAZORPAY SPECIFIC FIELDS ==========
      razorpay: {
        orderId: {
          type: String,
          trim: true,
          index: true
        },
        paymentId: {
          type: String,
          trim: true,
          index: true
        },
        signature: {
          type: String,
          trim: true
        },
        refundId: String,

        // Additional payment details
        paymentMethod: String, // card, netbanking, wallet, upi
        paymentEmail: String,
        paymentContact: String,

        // For UPI payments
        vpa: String, // Virtual Payment Address

        // For Card payments
        cardNetwork: String, // Visa, Mastercard, etc.
        cardLast4: String,
        cardType: String, // credit, debit

        // For Wallet payments
        walletName: String, // paytm, phonepe, etc.

        // For Net Banking
        bankName: String,

        // Error tracking
        errorCode: String,
        errorDescription: String,
        errorSource: String,
        errorStep: String,
        errorReason: String,

        // Refund details
        refundAmount: Number,
        refundStatus: {
          type: String,
          enum: ['pending', 'processed', 'failed']
        },
        refundSpeed: String, // normal, optimum
        refundInitiatedAt: Date,
        refundProcessedAt: Date,

        // Timestamps
        orderCreatedAt: Date,
        paymentCapturedAt: Date,
        attemptCount: {
          type: Number,
          default: 0
        }
      }
    },


    // // Rejection reason (if rejected)
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [500, "Rejection reason cannot exceed 500 characters"],
    },

    // // Who rejected the lead
    rejectedBy: {
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        refPath: "rejectedBy.userModel",
      },
      userModel: {
        type: String,
        enum: ["ServiceEngineer", "Vendor", "Admin"],
      },
      rejectedAt: {
        type: Date,
      },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
LeadManagementSchema.index({ status: 1, createdAt: -1 });
LeadManagementSchema.index({ assignedEngineerId: 1, status: 1 });
LeadManagementSchema.index({ assignedVendorId: 1, status: 1 });
LeadManagementSchema.index({ serviceDate: 1 });

// Virtual for acceptance status summary
LeadManagementSchema.virtual("acceptanceStatus").get(function () {
  if (!this.assignedEngineerId && !this.assignedVendorId) {
    return "not_assigned";
  }

  const engineerStatus = this.acceptance?.engineer?.isAccepted;
  const vendorStatus = this.acceptance?.vendor?.isAccepted;

  if (engineerStatus === false || vendorStatus === false) {
    return "rejected";
  }

  if (this.assignedEngineerId && this.assignedVendorId) {
    if (engineerStatus === true && vendorStatus === true) {
      return "fully_accepted";
    }
    if (engineerStatus === true || vendorStatus === true) {
      return "partially_accepted";
    }
    return "pending_response";
  }

  if (this.assignedEngineerId && engineerStatus === true) {
    return "accepted";
  }

  if (this.assignedVendorId && vendorStatus === true) {
    return "accepted";
  }

  return "pending_response";
});

// Method to accept lead by engineer
LeadManagementSchema.methods.acceptByEngineer = async function (remarks = "") {
  this.acceptance.engineer.isAccepted = true;
  this.acceptance.engineer.respondedAt = new Date();
  this.acceptance.engineer.remarks = remarks;

  // Update overall status if only engineer is assigned or both accepted
  if (!this.assignedVendorId || this.acceptance.vendor.isAccepted === true) {
    this.isAccepted = true;
    this.status = "pending";
  }

  return await this.save();
};

// Method to reject lead by engineer
LeadManagementSchema.methods.rejectByEngineer = async function (reason, engineerId) {

  // Step 1: Add this engineer to tried list
  if (!this.triedEngineers) this.triedEngineers = [];
  if (!this.triedEngineers.includes(engineerId)) {
    this.triedEngineers.push(engineerId);
  }

  // Step 2: Clear current assigned engineer
  this.assignedEngineerId = null;

  // Step 3: Find next engineer in same area
  const ServiceEngineer = mongoose.model("ServiceEngineer");

  const nextEngineer = await ServiceEngineer.findOne({
    assignedArea: this.assignedArea,       // SAME AREA
    status: "active",
    _id: { $nin: this.triedEngineers },    // ignore rejected engineers
  });

  if (nextEngineer) {
    // Assign next engineer
    this.assignedEngineerId = nextEngineer._id;
    this.status = "pending";  // waiting for next engineer
  } else {
    // No more engineers left in this area
    this.status = "no_engineer_available";
    this.rejectionReason = reason;
  }

  return await this.save();
};


// Method to accept lead by vendor
LeadManagementSchema.methods.acceptByVendor = async function (remarks = "") {
  this.acceptance.vendor.isAccepted = true;
  this.acceptance.vendor.respondedAt = new Date();
  this.acceptance.vendor.remarks = remarks;

  // Update overall status if only vendor is assigned or both accepted
  if (!this.assignedEngineerId || this.acceptance.engineer.isAccepted === true) {
    this.isAccepted = true;
    this.status = "pending";
  }

  return await this.save();
};

// Method to reject lead by vendor
LeadManagementSchema.methods.rejectByVendor = async function (reason) {
  this.acceptance.vendor.isAccepted = false;
  this.acceptance.vendor.respondedAt = new Date();
  this.acceptance.vendor.remarks = reason;
  this.status = "rejected";
  this.rejectionReason = reason;
  this.rejectedBy = {
    userId: this.assignedVendorId,
    userModel: "Vendor",
    rejectedAt: new Date(),
  };

  return await this.save();
};

// Method for admin override
LeadManagementSchema.methods.adminOverride = async function (adminId, action, remarks) {
  this.acceptance.admin.overridden = true;
  this.acceptance.admin.overriddenBy = adminId;
  this.acceptance.admin.overriddenAt = new Date();
  this.acceptance.admin.remarks = remarks;

  if (action === "accept") {
    this.isAccepted = true;
    this.status = "pending";
  } else if (action === "reject") {
    this.status = "rejected";
    this.rejectionReason = remarks;
    this.rejectedBy = {
      userId: adminId,
      userModel: "Admin",
      rejectedAt: new Date(),
    };
  }

  return await this.save();
};


module.exports = mongoose.model("LeadManagement", LeadManagementSchema);
