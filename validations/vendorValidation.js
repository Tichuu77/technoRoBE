const Joi = require("joi");

const createVendorSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  companyName: Joi.string().max(150).allow(""),
  phone: Joi.string()
    .pattern(/^[0-9]{10}$/)
    .required()
    .messages({ "string.pattern.base": "Phone number must be 10 digits" }),
  email: Joi.string().email().required(),
  address: Joi.string().max(300).allow(""),
  password: Joi.string().min(6).required(),
   addedBy: Joi.string().optional(),
//   status: Joi.string().valid("active", "inactive").default("active"),
});

const updateVendorSchema = Joi.object({
  name: Joi.string().min(2).max(100),
  companyName: Joi.string().max(150),
  phone: Joi.string().pattern(/^[0-9]{10}$/),
  email: Joi.string().email(),
  address: Joi.string().max(300),
  password: Joi.string().min(6),
  status: Joi.string().valid("active", "inactive"),
     addedBy: Joi.string().optional(),
}).min(1);

const querySchema = Joi.object({
  status: Joi.string().valid("active", "inactive"),
  isAccountVerified: Joi.string().valid("true", "false"),
  search: Joi.string().allow(""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

const loginSchema = Joi.object({
 phone: Joi.string().pattern(/^[0-9]{10}$/).required(),
  password: Joi.string().required(),
});

module.exports = {
  createVendorSchema,
  updateVendorSchema,
  querySchema,
  loginSchema,
};
