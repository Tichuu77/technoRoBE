// validations/serviceEngineerValidation.js
const Joi = require("joi");

exports.createEngineerValidation = Joi.object({
  name: Joi.string().min(3).max(50).required(),
  email: Joi.string().email().optional(),
  phone: Joi.string().pattern(/^[0-9]{10}$/).required(),
  password: Joi.string().min(6).required(),
  assignedArea: Joi.string().allow("", null).required(),
  skills: Joi.array().items(Joi.string()).optional(),
});

exports.updateEngineerValidation = Joi.object({
  name: Joi.string().min(3).max(50).optional(),
  email: Joi.string().email().optional(),
  phone: Joi.string().pattern(/^[0-9]{10}$/).optional(),
  assignedArea: Joi.string().optional(),
  password: Joi.string().min(6).optional(),
  skills: Joi.array().items(Joi.string()).optional(),
  status: Joi.string().valid("active", "inactive", "block").optional(),
});
