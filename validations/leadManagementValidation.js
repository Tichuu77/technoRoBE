// validations/leadManagementValidation.js
const Joi = require("joi");
const { default: mongoose } = require("mongoose");
const objectIdPattern = /^[0-9a-fA-F]{24}$/;

const createLeadSchema = Joi.object({
  service: Joi.string()
    .pattern(objectIdPattern)
    .required()
    .messages({
      "string.pattern.base": "Invalid Service ID",
      "any.required": "Service is required",
    }),

  customer: Joi.string()
    .pattern(objectIdPattern)
    .required()
    .messages({
      "string.pattern.base": "Invalid Customer ID",
      "any.required": "Customer is required",
    }),

  serviceDate: Joi.date()
    .iso()

  ,
  // serviceType: Joi.string()

  //   .required()
  //   .messages({

  //     "any.required": "Service type is required",
  //   }),


  status: Joi.string()
    .valid("new", "progress", "complete")
    .default("new"),

  assignedVendorId: Joi.string()
    .pattern(objectIdPattern)
    .allow(null, "")
    .messages({ "string.pattern.base": "Invalid Vendor ID" }),

  assignedEngineerId: Joi.string()
    .pattern(objectIdPattern)
    .allow(null, "")
    .messages({ "string.pattern.base": "Invalid Engineer ID" }),

  isAccepted: Joi.boolean().default(false),

  remarks: Joi.string()
    .allow("")
    .max(500)
    .messages({ "string.max": "Remarks cannot exceed 500 characters" }),
});

const updateLeadSchema = createLeadSchema.fork(Object.keys(createLeadSchema.describe().keys), (schema) =>
  schema.optional()
);

const idParamSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .required()
    .messages({ "string.pattern.base": "Invalid Lead ID" }),
});


const objectId = (value, helpers) => {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return helpers.message("Invalid ObjectId");
  }
  return value;
};


const leadValidation = {
  // Accept/Reject Lead
  respondToLead: Joi.object({
    action: Joi.string().valid("accept", "reject").required().messages({
      "any.only": "Action must be either 'accept' or 'reject'",
      "any.required": "Action is required",
    }),
    remarks: Joi.string()
      .max(500)
      .trim()
      .when("action", {
        is: "reject",
        then: Joi.required(),
        otherwise: Joi.optional().allow(""),
      })
      .messages({
        "any.required": "Remarks are required when rejecting a lead",
        "string.max": "Remarks cannot exceed 500 characters",
      }),

   
  }),

  // Admin Override
  adminOverride: Joi.object({
    action: Joi.string().valid("accept", "reject").required().messages({
      "any.only": "Action must be either 'accept' or 'reject'",
      "any.required": "Action is required",
    }),
    remarks: Joi.string().max(500).trim().required().messages({
      "string.max": "Remarks cannot exceed 500 characters",
      "any.required": "Remarks are required for admin override",
    }),
    adminId: Joi.string().custom(objectId).required().messages({
      "any.required": "Admin ID is required",
    }),
  }),

  // Lead ID validation
  leadId: Joi.object({
    id: Joi.string().custom(objectId).required().messages({
      "any.required": "Lead ID is required",
    }),
  }),
};




// Custom date validator that accepts DD/MM/YYYY format
const customDate = (value, helpers) => {
  // Check if it's DD/MM/YYYY format
  const ddmmyyyyRegex = /^(\d{2})\/(\d{2})\/(\d{4})$/;
  const match = value.match(ddmmyyyyRegex);

  if (match) {
    const [, day, month, year] = match;
    const date = new Date(`${year}-${month}-${day}`);

    // Check if date is valid
    if (isNaN(date.getTime())) {
      return helpers.message("Invalid date");
    }

    // Check if date is not in the past
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (date < today) {
      return helpers.message("Service date cannot be in the past");
    }

    return value;
  }

  // Check if it's ISO format (YYYY-MM-DD)
  const isoRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (isoRegex.test(value)) {
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      return helpers.message("Invalid date");
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (date < today) {
      return helpers.message("Service date cannot be in the past");
    }

    return value;
  }

  return helpers.message("Date must be in DD/MM/YYYY or YYYY-MM-DD format");
};

const assignLeadSchema = Joi.object({
  assignedVendorId: Joi.string().custom(objectId).optional().messages({
    "string.empty": "Vendor ID cannot be empty",
  }),
  assignedEngineerId: Joi.string().custom(objectId).optional().messages({
    "string.empty": "Engineer ID cannot be empty",
  }),
  serviceDate: Joi.string().custom(customDate).required().messages({
    "string.empty": "Service date is required",
    "any.required": "Service date is required",
  }),
  serviceTime: Joi.string()
    .pattern(/^[0-9]{1,2}\s*(am|pm)\s*-\s*[0-9]{1,2}\s*(am|pm)$/i)
    .required()
    .messages({
      "string.pattern.base": "Service time must be in format like '10am - 12pm' or '10 am - 12 pm'",
      "string.empty": "Service time is required",
      "any.required": "Service time is required",
    }),
})
  .or("assignedVendorId", "assignedEngineerId")
  .messages({
    "object.missing": "Either assignedVendorId or assignedEngineerId must be provided",
  });

module.exports = { createLeadSchema, leadValidation, updateLeadSchema, assignLeadSchema, idParamSchema };
