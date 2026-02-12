const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { number } = require("joi");
const vendorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Vendor name is required"],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    companyName: {
      type: String,
      trim: true,
      maxlength: 150,
    },
    phone: {
      type: String,
      unique: true,
      required: [true, "Phone number is required"],
      trim: true,
      match: [/^[0-9]{10}$/, "Phone number must be 10 digits"],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email format"],
    },

    businessInfo: {
      businessType: {
        type: String,
        enum: ["individual", "proprietor", "partnership", "pvt_ltd", "llp"],
        trim: true,
      },
      experience: {
        type: Number, // years
        min: 0,
        max: 50,
      },
      servicesOffered: {
        type: [String],
        index: true,
      },
    },

    addressInfo: {
      officeAddress: {
        type: String,
        trim: true,
      },
      city: {
        type: String,
        trim: true,
        index: true,
      },
      state: {
        type: String,
        trim: true,
      },
      pinCode: {
        type: String,
        match: /^[0-9]{6}$/,
      },
      serviceRadius: {
        type: Number, // KM
        min: 0,
      },
      serviceCities: {
        type: [String],
      },
    },

    businessDocuments: {
      gst: {
        number: String,
        fileUrl: String,
        verified: { type: Boolean, default: false },
      },
      pan: {
        number: String,
        fileUrl: String,
        verified: { type: Boolean, default: false },
      },
      aadhar: {
        number: String,
        fileUrl: String,
        verified: { type: Boolean, default: false },
      },
    },

    bankDetails: {
      accountHolderName: {
        type: String,
        trim: true,
      },
      accountNumber: {
        type: String,
        trim: true,
      },
      ifscCode: {
        type: String,
        trim: true,
        match: /^[A-Z]{4}0[A-Z0-9]{6}$/,
      },
      bankName: {
        type: String,
        trim: true,
      },
      upiId: {
        type: String,
        trim: true,
      },
    },

    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
    },
    isAccountVerified: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
    password: { type: String, required: true },
    otp: { type: String },
    otpExpires: { type: Date },
    otpResendCount: { type: Number, default: 0 },
    otpLastSentDate: { type: Date },
    otpVerified: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
  },
  { timestamps: true }
);

vendorSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});
// 🔍 Compare password
vendorSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

vendorSchema.statics.hashPassword = async function (password) {
  return await bcrypt.hash(password, 10);
};


module.exports = mongoose.model("Vendor", vendorSchema);
