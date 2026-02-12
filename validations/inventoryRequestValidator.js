const Joi = require("joi");
const mongoose = require("mongoose");

const objectId = (value, helpers) => {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return helpers.message("Invalid ObjectId");
  }
  return value;
};

const inventoryRequestValidation = {
  // Create Request
  createRequest: Joi.object({
   
    vendor: Joi.string().custom(objectId).optional().messages({
      "string.empty": "Vendor ID cannot be empty",
    }),
    item: Joi.string().custom(objectId).required().messages({
      "string.empty": "Item ID is required",
      "any.required": "Item ID is required",
    }),
    quantityRequested: Joi.number().integer().min(1).required().messages({
      "number.base": "Quantity must be a number",
      "number.min": "Quantity must be at least 1",
      "any.required": "Quantity requested is required",
    }),
    reason: Joi.string().max(500).trim().allow("").messages({
      "string.max": "Reason cannot exceed 500 characters",
    }),
    priority: Joi.string()
      .valid("low", "medium", "high", "urgent")
      .default("medium")
      .messages({
        "any.only": "Priority must be low, medium, high, or urgent",
      }),
  }),

  // Update Request
  updateRequest: Joi.object({
    quantityRequested: Joi.number().integer().min(1).messages({
      "number.min": "Quantity must be at least 1",
    }),
    reason: Joi.string().max(500).trim().allow("").messages({
      "string.max": "Reason cannot exceed 500 characters",
    }),
    priority: Joi.string()
      .valid("low", "medium", "high", "urgent")
      .messages({
        "any.only": "Priority must be low, medium, high, or urgent",
      }),
  }).min(1),

  // Approve Request
  approveRequest: Joi.object({
    quantityApproved: Joi.number().integer().min(1).required().messages({
      "number.base": "Approved quantity must be a number",
      "number.min": "Approved quantity must be at least 1",
      "any.required": "Approved quantity is required",
    }),
    remarks: Joi.string().max(500).trim().allow("").messages({
      "string.max": "Remarks cannot exceed 500 characters",
    }),
  }),

  // Reject Request
  rejectRequest: Joi.object({
    remarks: Joi.string().max(500).trim().required().messages({
      "string.empty": "Remarks are required for rejection",
      "string.max": "Remarks cannot exceed 500 characters",
      "any.required": "Remarks are required for rejection",
    }),
  }),

  // Issue Request
  issueRequest: Joi.object({
    remarks: Joi.string().max(500).trim().allow("").messages({
      "string.max": "Remarks cannot exceed 500 characters",
    }),
  }),

  // Query Validation
  getRequests: Joi.object({
    status: Joi.string().valid("pending", "approved", "rejected", "issued"),
    engineer: Joi.string().custom(objectId),
    vendor: Joi.string().custom(objectId),
    item: Joi.string().custom(objectId),
    priority: Joi.string().valid("low", "medium", "high", "urgent"),
    startDate: Joi.date(),
    endDate: Joi.date().min(Joi.ref("startDate")),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    sortBy: Joi.string()
      .valid("requestDate", "quantityRequested", "status", "priority")
      .default("requestDate"),
    sortOrder: Joi.string().valid("asc", "desc").default("desc"),
  }),

  // ID Validation
  requestId: Joi.object({
    id: Joi.string().custom(objectId).required().messages({
      "string.empty": "Request ID is required",
      "any.required": "Request ID is required",
    }),
  }),
};

module.exports = inventoryRequestValidation;