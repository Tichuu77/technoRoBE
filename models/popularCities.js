const mongoose = require("mongoose");

const popularCitySchema = new mongoose.Schema(
  {
    city: {
      type: String,
      required: [true, "City name is required"],
      trim: true,
    },
    state:{
      type: String,
      required: [true, "State name is required"],
    },
    mobile: {
      type: String,
      required: [true, "Mobile number is required"],
      match: [/^[0-9]{10}$/, "Please enter a valid 10-digit mobile number"],
      // unique:true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please enter a valid email address",
      ],
      // unique:true
    },
    whatsAppLink: {
      type: String,
      trim: true,
    //   validate: {
    //     validator: (v) =>
    //       !v ||
    //       /^(https?:\/\/)?(wa\.me|api\.whatsapp\.com)\/.+$/.test(v),
    //     message: "Invalid WhatsApp link format",
    //   },
    },

   
        // CONTENT (EDITOR HTML)
    overview: { type: String },
    features: { type: String },
    installation: { type: String },

    // RECENTLY SERVED CUSTOMERS
    servedCustomers: [
      {
        customerName: String,
        initials: String,
        serviceDate: Date,
        status: { type: String, default: "Served" },
        address: String,
        customerQuery: String,
      },
    ],

    // REVIEWS
    reviews: [
      {
        customerName: String,
        location: String,
        profileImage: String,
        rating: Number,
        reviewText: String,
      },
    ],

    // FAQ
    faqs: [
      {
        question: String,
        answer: String,
      },
    ],

    storeLocations: [
      {
        storeName: { type: String, required: true },
        fullAddress: { type: String, required: true },
        openingHours: { type: String, required: true },
    
        latitude: { type: Number },
        longitude: { type: Number },
    
        googleMapLink: { type: String }
      }
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("PopularCity", popularCitySchema);
