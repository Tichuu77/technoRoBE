// utils/auth.js
const jwt = require("jsonwebtoken");
const Admin = require("../models/adminModel");
const Customer = require("../models/customerModel");
const ServiceEngineer = require("../models/serviceEngineerModel");
const Vendor = require("../models/vendorModel");
const Manufacturer = require("../models/Manufacturer");

// Use env var
const JWT_SECRET = process.env.ACCESS_TOKEN_SECRET;
const JWT_EXPIRES_IN = process.env.ACCESS_TOKEN_EXPIRY;

/**
 * Generate JWT with payload { id, role }
 */
exports.generateToken = ({id ,role}) => {
  console.log("Generate Token",role)
  return jwt.sign(
      { id, role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );
};



/**
 * Authenticate: validate JWT, attach req.user { id, role, doc }
 * - token expected in Authorization: Bearer <token>
 * - looks up user document from the collection according to role
 */
exports.authenticate = async (req, res, next) => {
  try {

    
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ success: false, message: "Unauthorized: No token" });
    }

    const token = authHeader.split(" ")[1];
    console.log(token);

    let payload;
    try {
      payload = jwt.verify(token, JWT_SECRET);
      console.log(payload);
    } catch (err) {
      return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }

    const { id, role } = payload;
    console.log(role);
    if (!id || !role) {
      return res.status(401).json({ success: false, message: "Invalid token payload" });
    }

    // attach user doc depending on role
    let userDoc = null;
    switch (role) {
      case "admin":
        userDoc = await Admin.findById(id).select("-password -otp -otpExpiry");
        break;
      case "customer":
        userDoc = await Customer.findById(id).select("-password -otp -otpExpiry");
        break;
      case "engineer":
   
        userDoc = await ServiceEngineer.findById(id).select("-password -otp -otpExpiry");
        break;
      case "vendor":
        userDoc = await Vendor.findById(id).select("-password -otp -otpExpiry");
        break;
      case "manufacturer":
        userDoc = await Manufacturer.findById(id).select("-password -otp -otpExpiry");
        break;
      default:
        return res.status(401).json({ success: false, message: "Unknown role in token" });
    }

    if (!userDoc) {
      return res.status(401).json({ success: false, message: "User not found" });
    }

    // Attach minimal info for handlers
    req.user = {
      id: id,
      role,
      doc: userDoc,
    };

    next();
  } catch (err) {
    console.error("Auth middleware error:", err);
    res.status(500).json({ success: false, message: "Server error in authentication" });
  }
};

/**
 * authorize(...allowedRoles)
 * usage: router.get("/admin", authenticate, authorize("admin"))
 * can pass multiple roles: authorize("admin", "vendor")
 */
exports.authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Forbidden: Insufficient permissions" });
    }
    next();
  };
};

/* Optional helpers -> syntactic sugar */
exports.isAdmin = [exports.authenticate, exports.authorize("admin")];
exports.isCustomer = [exports.authenticate, exports.authorize("customer")];
exports.isEngineer = [exports.authenticate, exports.authorize("engineer", "serviceEngineer")];
exports.isVendor = [exports.authenticate, exports.authorize("vendor")];
exports.isManufacturer = [exports.authenticate, exports.authorize("manufacturer")];
