const Joi = require("joi");

exports.addAddressValidation = Joi.object({
  street: Joi.string().trim().min(3).required().messages({
    "string.empty": "Street is required",
    "string.min": "Street must be at least 3 characters",
  }),

  city: Joi.string().trim().required().messages({
    "string.empty": "City is required",
  }),

  state: Joi.string().trim().required().messages({
    "string.empty": "State is required",
  }),

  pincode: Joi.string()
    .pattern(/^\d{6}$/)
    .required()
    .messages({
      "string.empty": "Pincode is required",
      "string.pattern.base": "Pincode must be 6 digits",
    }),

  landmark: Joi.string().trim().allow(""),

  isDefault: Joi.boolean().optional(),
});


exports.updateAddressValidation = Joi.object({
  street: Joi.string().trim().min(3).messages({
    "string.min": "Street must be at least 3 characters",
  }),

  city: Joi.string().trim(),

  state: Joi.string().trim(),

  pincode: Joi.string().pattern(/^\d{6}$/).messages({
    "string.pattern.base": "Pincode must be 6 digits",
  }),

  landmark: Joi.string().trim().allow(""),

  isDefault: Joi.boolean(),
}).min(1); // 👈 at least one field required
