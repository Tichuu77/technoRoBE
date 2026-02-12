const mongoose = require("mongoose");
const LeadManagement = require("./LeadManagementModel")
const OrderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      default: () => `ORD-${Date.now()}`,
    },

    orderedDate: {
      type: Date,
      required: true,
      default: Date.now,
    },

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },

    items: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
        },
        name: { type: String },
        quantity: { type: Number, default: 1 },
        price: { type: Number, required: true },
        discount: { type: Number, default: 0 },
        subtotal: { type: Number, default: 0 },
      },
    ],

    services: [
      {
        serviceId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Service",
        },
        name: { type: String },
        price: { type: Number, required: true },
        quantity: { type: Number, default: 1 },
        discount: { type: Number, default: 0 },
        subtotal: { type: Number, default: 0 },
      },
    ],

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

    shippingCost: {
      type: Number,
      default: 0,
    },
    assignedVendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      default: null,
      index: true,
    },




    assignedManufacturerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Manufacturer",
      default: null,
      index: true,
    },

    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      addressLine1: { type: String, required: true },
      addressLine2: { type: String },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    },

   // Payment Information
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



    orderStatus: {
      type: String,
      enum: [
        "assigned",
        "pending",
        "confirmed",
        "processing",
        "assigned_deliveryPartner",
        "pickedUp_by_deliveryPartner",
        "shipped",
        "out_for_delivery",
        "delivered",
        "cancelled",
        "refunded",
        "rejected"
      ],
      default: "pending",
    },

    
    deliveryPartner: {
      type: String
    },

    statusHistory: [{
      status: String,
      timestamp: {
        type: Date,
        default: Date.now
      },
      updatedBy: {
        type: String,
        enum: ['Vendor', 'Admin', "Customer", "Manufacturer"]
      },
      updatedById: mongoose.Schema.Types.ObjectId,
      note: String
    }],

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

    notes: {
      type: String,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
  }
);

// 🧮 Calculate subtotal and total before saving
OrderSchema.pre("save", function (next) {
  // ---- Convert all fields to proper numbers first ----
  const safeNumber = (v) => (isNaN(Number(v)) ? 0 : Number(v));

  // ---- Items total ----
  const itemTotal = this.items.reduce((sum, item) => {
    const price = safeNumber(item.price);
    const qty = safeNumber(item.quantity);
    const discount = safeNumber(item.discount);
    return sum + price * qty - discount;
  }, 0);

  // ---- Services total ----
  const serviceTotal = this.services.reduce((sum, s) => {
    const price = safeNumber(s.price);
    const qty = safeNumber(s.quantity);
    const discount = safeNumber(s.discount);
    return sum + price * qty - discount;
  }, 0);

  // ---- Subtotal for all items + services ----
  this.subtotal = itemTotal + serviceTotal;

  // ---- Taxes & fees (GST, service tax, etc.) ----
  let taxTotal = 0;

  if (this.taxesAndFees) {
    // if taxesAndFees = { gst: 18, total: 150 }
    if (typeof this.taxesAndFees === "object") {
      taxTotal = safeNumber(this.taxesAndFees.total);
    } else {
      taxTotal = safeNumber(this.taxesAndFees);
    }
  }

  // ---- Final total ----
  this.totalAmount =
    this.subtotal +
    safeNumber(taxTotal) +
    safeNumber(this.plateformFess) +
    safeNumber(this.shippingCost);

  next();
});


// 🧩 Virtual field for total item count
OrderSchema.virtual("totalItems").get(function () {
  return (
    this.items.reduce((sum, item) => sum + item.quantity, 0) +
    this.services.reduce((sum, s) => sum + s.quantity, 0)
  );
});


// OrderSchema.post("save", async function (doc, next) {
//   try {
//     // Check if there are any services in the order
//     if (doc.services && doc.services.length > 0) {
//       for (const service of doc.services) {
//         await LeadManagement.create({
//           customer: doc.customer,
//           service: service.serviceId,
//           status: "new",
//           orderId: doc._id


//         });

//         console.log(
//           `✅ Lead created for service '${service.name}' (Order: ${doc.orderId})`
//         );
//       }
//     } else {
//       console.log(`ℹ️ No services in order ${doc.orderId} — Lead not created.`);
//     }

//     next();
//   } catch (error) {
//     console.error("❌ Error creating leads after order save:", error);
//     next(error);
//   }
// });

// 🔍 Indexes for faster queries
OrderSchema.index({ orderId: 1 });
OrderSchema.index({ customer: 1 });
OrderSchema.index({ orderedDate: -1 });
OrderSchema.index({ orderStatus: 1 });

module.exports = mongoose.model("Order", OrderSchema);
