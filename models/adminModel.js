const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// 🔹 Define Permission Schema
const PermissionSchema = new mongoose.Schema(
  {
    module: {
      type: String,
      required: true,
      trim: true,
    },
    permissions: {
      add: { type: Boolean, default: false },
      edit: { type: Boolean, default: false },
      view: { type: Boolean, default: false },
      delete: { type: Boolean, default: false },
    },
  },
  { _id: false } // prevent nested _id for cleaner structure
);

// 🔹 Define Admin Schema
const adminSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email format"],
    },
    mobile: {
      type: String,
      // required: [true, "Mobile number is required"],
      trim: true,
      unique: true,
      match: [/^[0-9]{10}$/, "Mobile number must be 10 digits"],
    },
    password: {
      type: String,
      minlength: 6,
      select: false, // hidden in queries by default
    },
    picture: {
      type: String,
      default: "https://avatar.iran.liara.run/public/boy",
    },

    role: {
      type: String,
      enum: ["admin", "subAdmin"],
      default: "admin",
    },

    // ✅ Permissions Array
    permissions: {
      type: [PermissionSchema],
      default: [
        {
          module: "dashboard",
          permissions: { add: true, edit: true, view: true, delete: true },
        },
        {
          module: "Ro-Service-Popular-Cities",
          permissions: { add: true, edit: true, view: true, delete: false },
        },
        {
          module: "Manufacturer",
          permissions: { add: true, edit: true, view: true, delete: true },
        },
        {
          module: "Vendor",
          permissions: { add: true, edit: true, view: true, delete: true },
        },
        {
          module: "Service-Engineer",
          permissions: { add: false, edit: false, view: true, delete: false },
        },
        {
          module: "Customer",
          permissions: { add: false, edit: true, view: true, delete: false },
        },
        {
          module: "Lead-Management",
          permissions: { add: false, edit: true, view: true, delete: false },
        },
        {
          module: "Order-Management",
          permissions: { add: false, edit: true, view: true, delete: false },
        },
        {
          module: "Product-Spare-Parts",
          permissions: { add: false, edit: true, view: true, delete: false },
        },
        {
          module: "Services-AMC-Plan",
          permissions: { add: false, edit: true, view: true, delete: false },
        },

        {
          module: "Send-Notification",
          permissions: { add: false, edit: true, view: true, delete: false },
        },
        {
          module: "Message",
          permissions: { add: false, edit: true, view: true, delete: false },
        },
        {
          module: "Roles-Permissions",
          permissions: { add: false, edit: true, view: true, delete: false },
        },
        {
          module: "Report- Analytics",
          permissions: { add: false, edit: true, view: true, delete: false },
        },
      ],
    },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },

    // 🔐 OTP Verification Fields
    otp: { type: String },
    otpExpires: { type: Date },
    otpResendCount: { type: Number, default: 0 },
    otpLastSentDate: { type: Date },
    otpVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// 🧂 Hash password before saving
adminSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// 🔍 Compare password
adminSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("Admin", adminSchema);
