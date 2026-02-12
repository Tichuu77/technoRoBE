const Joi = require("joi");

const customerValidation = {
  // Create Customer Validation
  createCustomer: Joi.object({
    name: Joi.string().trim().min(2).max(100).required().messages({
      "string.empty": "Customer name is required",
      "string.min": "Name must be at least 2 characters",
      "string.max": "Name cannot exceed 100 characters",
      "any.required": "Customer name is required",
    }),
    phone: Joi.string()
      .pattern(/^[6-9]\d{9}$/)
      .required()
      .messages({
        "string.pattern.base": "Please provide a valid 10-digit phone number",
        "any.required": "Phone number is required",
      }),
    email: Joi.string().email().optional().messages({
      "string.email": "Please provide a valid email address",
    }),
   
addresses: Joi.alternatives()
    .try(
      // Accept as array
      Joi.array().items(
        Joi.object({
          street: Joi.string().trim().required().messages({
            "string.empty": "Street is required"
          }),
          city: Joi.string().trim().required().messages({
            "string.empty": "City is required"
          }),
          state: Joi.string().trim().required().messages({
            "string.empty": "State is required"
          }),
          pincode: Joi.string()
            .pattern(/^\d{6}$/)
            .required()
            .messages({
              "string.empty": "Pincode is required",
              "string.pattern.base": "Please provide a valid 6-digit pincode",
            }),
          landmark: Joi.string().trim().allow(""),
          isDefault: Joi.boolean(),
        })
      ),
      // Accept as JSON string and convert
      Joi.string().custom((value, helpers) => {
        try {
          const parsed = JSON.parse(value);
          if (!Array.isArray(parsed)) {
            return helpers.error('array.base');
          }
          return parsed;
        } catch (e) {
          return helpers.error('string.json');
        }
      })
    )
    .messages({
      'array.base': 'Addresses must be an array',
      'string.json': 'Addresses must be a valid JSON array',
    }),


  
    gender: Joi.string()
      .valid("male", "female", "other")
      .optional()
      .messages({
        "any.only": "Gender must be male, female, or other",
      }),
    status: Joi.string()
      .valid("active", "inactive", "blocked")
      .default("active")
      .messages({
        "any.only": "Status must be active, inactive, or blocked",
      }),
    dateOfBirth: Joi.date().max("now").messages({
      "date.max": "Date of birth cannot be in the future",
    }),
    alternatePhone: Joi.string()
      .pattern(/^[6-9]\d{9}$/)
      .allow("")
      .messages({
        "string.pattern.base":
          "Please provide a valid 10-digit alternate phone number",
      }),
    notes: Joi.string().max(500).allow("").messages({
      "string.max": "Notes cannot exceed 500 characters",
    }),
    isVerified: Joi.boolean().default(false),
  }),

  // Update Customer Validation
  updateCustomer: Joi.object({
    name: Joi.string().trim().min(2).max(100).messages({
      "string.min": "Name must be at least 2 characters",
      "string.max": "Name cannot exceed 100 characters",
    }),
    phone: Joi.string()
      .pattern(/^[6-9]\d{9}$/)
      .messages({
        "string.pattern.base": "Please provide a valid 10-digit phone number",
      }),
    email: Joi.string().email().messages({
      "string.email": "Please provide a valid email address",
    }),
 addresses: Joi.alternatives()
    .try(
      // Accept as array
      Joi.array().items(
        Joi.object({
          street: Joi.string().trim().required().messages({
            "string.empty": "Street is required"
          }),
          city: Joi.string().trim().required().messages({
            "string.empty": "City is required"
          }),
          state: Joi.string().trim().required().messages({
            "string.empty": "State is required"
          }),
          pincode: Joi.string()
            .pattern(/^\d{6}$/)
            .required()
            .messages({
              "string.empty": "Pincode is required",
              "string.pattern.base": "Please provide a valid 6-digit pincode",
            }),
          landmark: Joi.string().trim().allow(""),
          isDefault: Joi.boolean(),
        })
      ),
      // Accept as JSON string and convert
      Joi.string().custom((value, helpers) => {
        try {
          const parsed = JSON.parse(value);
          if (!Array.isArray(parsed)) {
            return helpers.error('array.base');
          }
          return parsed;
        } catch (e) {
          return helpers.error('string.json');
        }
      })
    )
    .messages({
      'array.base': 'Addresses must be an array',
      'string.json': 'Addresses must be a valid JSON array',
    }),

    AMCServices: Joi.alternatives().try(
      Joi.array().items(
        Joi.string().pattern(/^[0-9a-fA-F]{24}$/)
      ),
      Joi.string().pattern(/^[0-9a-fA-F]{24}$/)
    ),
    gender: Joi.string().valid("male", "female", "other").messages({
      "any.only": "Gender must be male, female, or other",
    }),
    status: Joi.string()
      .valid("active", "inactive", "blocked")
      .messages({
        "any.only": "Status must be active, inactive, or blocked",
      }),
    dateOfBirth: Joi.date().max("now").messages({
      "date.max": "Date of birth cannot be in the future",
    }),
    alternatePhone: Joi.string()
      .pattern(/^[6-9]\d{9}$/)
      .allow("")
      .messages({
        "string.pattern.base":
          "Please provide a valid 10-digit alternate phone number",
      }),
    notes: Joi.string().max(500).allow("").messages({
      "string.max": "Notes cannot exceed 500 characters",
    }),
    totalOrders: Joi.number().min(0),
    totalSpent: Joi.number().min(0),
    lastOrderDate: Joi.date(),
    isVerified: Joi.boolean(),
  }).min(1),

  // Query/Filter Validation
  getCustomers: Joi.object({
    status: Joi.string().valid("active", "inactive", "blocked"),
    gender: Joi.string().valid("male", "female", "other"),
    city: Joi.string().trim(),
    state: Joi.string().trim(),
    search: Joi.string().trim(),
    isVerified: Joi.boolean(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    sortBy: Joi.string()
      .valid("name", "createdAt", "totalOrders", "totalSpent")
      .default("createdAt"),
    sortOrder: Joi.string().valid("asc", "desc").default("desc"),
  }),

  // ID Validation
  customerId: Joi.object({
    id: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
      .messages({
        "string.pattern.base": "Invalid customer ID format",
        "any.required": "Customer ID is required",
      }),
  }),



  login : Joi.object({
    mobile: Joi.string().pattern(/^[0-9]{10}$/).required(),
    password: Joi.string().required(),
  })
  
};

module.exports = customerValidation;