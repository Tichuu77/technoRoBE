const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const ManufacturerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    companyName: {
      type: String,
      trim: true,
      maxlength: 150,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
    },

    phone: {
      type: String,
      required: true,
      unique: true,
      match: [/^[0-9]{10}$/, "Phone number must be 10 digits"],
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
      aadhar: {
        number: {
          type: String,
          unique: true,
          sparse: true,
          default: undefined   // 🔥 MUST
        },
        fileUrl: String,
        verified: { type: Boolean, default: false }
      },
      pan: {
        number: {
          type: String,
          unique: true,
          sparse: true,
          default: undefined
        },
        fileUrl: String,
        verified: { type: Boolean, default: false }
      },
      gst: {
        number: {
          type: String,
          unique: true,
          sparse: true,
          default: undefined
        },
        fileUrl: String,
        verified: { type: Boolean, default: false }
      }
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
    password: { type: String, required: true, minlength: 6 },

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

// ✅ Hash password before saving
ManufacturerSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// ✅ Compare password
ManufacturerSchema.methods.comparePassword = function (password) {
  return bcrypt.compare(password, this.password);
};

module.exports = mongoose.model("Manufacturer", ManufacturerSchema);
