const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema(
  {
    // 🔹 AUTO USERNAME (System generated)
    username: {
      type: String,
      unique: true,
      
    },

    // 🔹 OPTIONAL NAME (can be added later)
    name: {
      type: String,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    // 🔹 PRIMARY LOGIN FIELD
    phone: {
      type: String,
      required: true,
      unique: true,
      match: [/^[6-9]\d{9}$/, "Invalid Indian phone number"],
      
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
     
      sparse: true, // 🔥 important (allows null values)
    },

    // 🔹 OTP FIELDS
    otp: { type: String },
    otpExpires: { type: Date },
    otpResendCount: { type: Number, default: 0 },
    otpLastSentDate: { type: Date },
    otpVerified: { type: Boolean, default: false },

    // 🔹 ADDRESS
    addresses: [
      {
        street: String,
        city: String,
        state: String,
        pincode: String,
        landmark: String,
        isDefault: { type: Boolean, default: false },
      },
    ],

    // 🔹 CART (Product + Service)
    carts: [
      {
        itemId: {
          type: mongoose.Schema.Types.ObjectId,
          required: true,
          refPath: "carts.itemModel",
        },
        itemModel: {
          type: String,
          enum: ["Product", "Service"],
          required: true,
        },
        quantity: {
          type: Number,
          default: 1,
          min: 1,
        },
        price: {
          type: Number,
          required: true,
        },
      },
    ],

    AMCServices: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Service",
      },
    ],

    gender: {
      type: String,
      enum: ["male", "female", "other"],
    },

    status: {
      type: String,
      enum: ["active", "inactive", "blocked"],
      default: "active",
      index: true,
    },

    profileImage: {
      type: String,
      default: "https://cdn-icons-png.flaticon.com/512/847/847969.png"
    },
    alternatePhone: {
      type: String,
      match: [/^[6-9]\d{9}$/],
    },

    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
    },
    

    totalOrders: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    lastOrderDate: Date,

    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

//
// 🔹 INDEXES
//
// customerSchema.index({ phone: 1 });
customerSchema.index({ username: 1 });
customerSchema.index({ status: 1, createdAt: -1 });

//
// 🔹 PRE SAVE CLEANUP
//
customerSchema.pre("save", function (next) {
  if (this.phone) this.phone = this.phone.replace(/\s+/g, "");
  if (this.alternatePhone)
    this.alternatePhone = this.alternatePhone.replace(/\s+/g, "");
  next();
});

//
// 🔹 AUTO USERNAME GENERATOR (FOR OTP REGISTER)
//
customerSchema.pre("save", function (next) {
  if (!this.username && this.phone) {
    this.username = `user_${this.phone.slice(-4)}_${Date.now()
      .toString()
      .slice(-4)}`;
  }
  next();
});

module.exports = mongoose.model("Customer", customerSchema);
