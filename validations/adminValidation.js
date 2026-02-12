// validations/adminValidation.js
const Joi = require("joi");

exports.registerAdmin = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().optional().allow(""),
  mobile: Joi.string().pattern(/^[0-9]{10}$/).required(),
  password: Joi.string().min(6).required(),
  role: Joi.string().valid("admin", "subAdmin").optional(),
  permissions: Joi.array().optional()
});

exports.loginAdmin = Joi.object({
  mobile: Joi.string().pattern(/^[0-9]{10}$/).required(),
  password: Joi.string().required(),
});

exports.updateAdmin = Joi.object({
  name: Joi.string().min(2).max(100).optional(),
  email: Joi.string().email().optional().allow(""),
  mobile: Joi.string().pattern(/^[0-9]{10}$/).optional(),
  picture: Joi.string().uri().optional(),
  status: Joi.string().valid("active", "inactive").optional(),
  role: Joi.string().valid("admin", "subAdmin").optional(),
  permissions: Joi.array().optional(), password: Joi.string().min(6).optional(),
});

exports.changePassword = Joi.object({
  oldPassword: Joi.string().required(),
  newPassword: Joi.string().min(6).required(),
});
exports.revenueSummaryValidation = Joi.object({
  year: Joi.number()
    .integer()
    .min(2000)
    .max(2100)
    .required()
    .messages({
      "any.required": "Year is required",
      "number.base": "Year must be a number",
      "number.min": "Year must be greater than 2000",
      "number.max": "Year must be lower than 2100"
    }),

  month: Joi.number()
    .integer()
    .min(1)
    .max(12)
    .required()
    .messages({
      "any.required": "Month is required",
      "number.base": "Month must be a number",
      "number.min": "Month must be between 1 and 12",
      "number.max": "Month must be between 1 and 12"
    }),
});
