const Joi = require("joi");

// ✅ Register validation
exports.registerManufacturerValidation = Joi.object({
  name: Joi.string().trim().min(2).max(100).required().messages({
    "string.empty": "Name is required",
  }),

  email: Joi.string().email().allow("", null).messages({
    "string.email": "Invalid email format",
  }),

  phone: Joi.string()
    .pattern(/^[0-9]{10}$/)
    .required()
    .messages({
      "string.empty": "Phone number is required",
      "string.pattern.base": "Phone number must be 10 digits",
    }),

  password: Joi.string().min(6).max(50).required().messages({
    "string.empty": "Password is required",
    "string.min": "Password must be at least 6 characters",
  }),

  // ✅ Aadhaar: 12 digits only, not starting with 0 or 1
  aadharNo: Joi.string()
    .pattern(/^[2-9]{1}[0-9]{11}$/)
    .allow("", null)
    .messages({
      "string.pattern.base": "Aadhaar number must be 12 digits and not start with 0 or 1",
    }),

  // ✅ PAN: 10 characters — 5 letters + 4 digits + 1 letter (e.g. ABCDE1234F)
  panNo: Joi.string()
    .pattern(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/)
    .allow("", null)
    .uppercase()
    .messages({
      "string.pattern.base": "PAN must be in format ABCDE1234F (5 letters, 4 digits, 1 letter)",
    }),

  // ✅ GST: 15 characters — official GST format
  gst: Joi.string()
    .pattern(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/)
    .allow("", null)
    .uppercase()
    .messages({
      "string.pattern.base": "Invalid GST number format",
    }),

  bankDetails: Joi.object({
    bankName: Joi.string().allow("", null),
    accountHolderName: Joi.string().allow("", null),
    accountNumber: Joi.string().pattern(/^[0-9]{9,18}$/).allow("", null).messages({
      "string.pattern.base": "Account number must be between 9 and 18 digits",
    }),
    ifscCode: Joi.string()
      .pattern(/^[A-Z]{4}0[A-Z0-9]{6}$/)
      .allow("", null)
      .uppercase()
      .messages({
        "string.pattern.base": "Invalid IFSC code format (e.g., SBIN0001234)",
      }),
    accountType: Joi.string().valid("saving", "current").allow("", null),
  }).optional(),

  address: Joi.string().allow("", null),

 

  addedBy: Joi.string().optional(),
});

// ✅ Login validation
exports.loginManufacturerValidation = Joi.object({
  phone: Joi.string()
    .pattern(/^[0-9]{10}$/)
    .required()
    .messages({
      "string.empty": "Phone number is required",
      "string.pattern.base": "Phone number must be 10 digits",
    }),

  password: Joi.string().min(6).required().messages({
    "string.empty": "Password is required",
    "string.min": "Password must be at least 6 characters",
  }),
});

// ✅ Update validation
exports.updateManufacturerValidation = Joi.object({
  name: Joi.string().trim().min(2).max(100),
  email: Joi.string().email().allow("", null),
  phone: Joi.string().pattern(/^[0-9]{10}$/),

  aadharNo: Joi.string()
    .pattern(/^[2-9]{1}[0-9]{11}$/)
    .allow("", null)
    .messages({
      "string.pattern.base": "Aadhaar number must be 12 digits and not start with 0 or 1",
    }),

  panNo: Joi.string()
    .pattern(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/)
    .allow("", null)
    .uppercase()
    .messages({
      "string.pattern.base": "PAN must be in format ABCDE1234F",
    }),
  password: Joi.string().min(6),
  gst: Joi.string()
    .pattern(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/)
    .allow("", null)
    .uppercase()
    .messages({
      "string.pattern.base": "Invalid GST number format",
    }),

 bankDetails: Joi.object({
    bankName: Joi.string().allow("", null),
    accountHolderName: Joi.string().allow("", null),
    accountNumber: Joi.string().pattern(/^[0-9]{9,18}$/).allow("", null).messages({
      "string.pattern.base": "Account number must be between 9 and 18 digits",
    }),
    ifscCode: Joi.string()
      .pattern(/^[A-Z]{4}0[A-Z0-9]{6}$/)
      .allow("", null)
      .uppercase()
      .messages({
        "string.pattern.base": "Invalid IFSC code format (e.g., SBIN0001234)",
      }),
    accountType: Joi.string().valid("saving", "current").allow("", null),
  }).optional(),

  address: Joi.string().allow("", null),
  status: Joi.string().valid("active", "inactive"),
});
