const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const serviceEngineerSchema = new mongoose.Schema(
  {
    // 🔹 STEP 1 – Identity
    name: { type: String },
    phone: {
      type: String,
    
      unique: true,
      match: [/^[6-9]\d{9}$/, "Invalid mobile number"],
    },
    password: { type: String },

    // 🔹 OTP
    otp: String,
    otpExpires: Date,
    otpVerified: { type: Boolean, default: false },

    // 🔹 STEP 2 – Skills
    serviceTypes: {
      type: [String], // Installation, Repair, Maintenance
      enum: ["Installation", "Repair", "Maintenance"],
    },
    experience: Number,

    // 🔹 STEP 3 – Location
    location: {
      pincode: String,
      city: String,
      state: String,
      serviceRadius: Number, // KM
    },

    // 🔹 STEP 4 – KYC
    kyc: {
      aadharNumber: String,
      panNumber: String,
    },

    // 🔹 STEP 5 – Payment
    bankDetails: {
      accountNumber: String,
      ifscCode: String,
      accountHolderName: String,
    },

    // 🔹 Admin Verification
    isAccountVerified: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

// 🔐 Password hash
serviceEngineerSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

serviceEngineerSchema.methods.comparePassword = function (password) {
  return bcrypt.compare(password, this.password);
};

module.exports = mongoose.model("ServiceEngineer", serviceEngineerSchema);