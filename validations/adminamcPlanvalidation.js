const Joi = require("joi");

const amcPlanSchema = {

    createamcPlan: Joi.object({
        name: Joi.string().min(2).max(100).required().messages({
            "string.base": "Name must be a string",
            "string.empty": "Name cannot be empty",
            "string.min": "Name must be at least 3 characters",
            "string.max": "Please add correct name (max 30 characters allowed)",
            "any.required": "Name is required",
        }),
        price: Joi.number().min(0).required()
            .messages({
                "price.base": "price must be a Number",
                "price.empty": "price cannot be empty",
                "any.require": "price must be required"
            }),
        duration: Joi.number().required()
        .messages({
                "duration.base": "price must be a Number",
                "duration.empty": "price cannot be empty",
                "duration.require": "price must be required"
            }),
        discount: Joi.number().min(0).required().default(0)
            .messages({
                "discount.base": "discount must be a Number",
                "discount.empty": "discount cannot be empty",
                "any.require": "discount must be required"
            }),
        description: Joi.string().min(3).max(500).required()
            .messages({
                "description.base": "description must be a string",
                "description.empty": "description cannot be empty",
                "description.min": "description must be at least 3 characters",
                "description.max": "Please add correct description (max 30 characters allowed)",
                "any.require": "description must be required"
            }),
        features: Joi.string().max(500).required()
        .messages({
            "feature.empty": "feature cannot be empty",
             "any.require": "description must be required"
        }),
        // images: Joi.array().items(Joi.string().uri()).min(1).max(5).required()

    }),

    updatePlan: Joi.object({
        name: Joi.string().min(2).max(30)
            .messages({
                "string.base": "Name must be a string",
                "string.empty": "Name cannot be empty",
                "string.min": "Name must be at least 3 characters",
                "string.max": "Please add correct name (max 30 characters allowed)",
            }),
        price: Joi.number().min(0) .messages({
                "price.base": "price must be a Number",
                "price.empty": "price cannot be empty",
            }),
        duration: Joi.number()
         .messages({
                "duration.base": "price must be a Number",
                "duration.empty": "price cannot be empty",
                "duration.require": "price must be required"
            }),
        discount: Joi.number().min(0)
        .messages({
                "discount.base": "discount must be a Number",
                "discount.empty": "discount cannot be empty",
            }),
        description: Joi.string().min(3).max(500)
         .messages({
                "description.base": "description must be a string",
                "description.empty": "description cannot be empty",
                "description.min": "description must be at least 3 characters",
                "description.max": "Please add correct description (max 30 characters allowed)",
            }),
        features: Joi.string().max(500)
        .messages({
            "feature.empty": "feature cannot be empty",   
        }),
    })

}


module.exports = amcPlanSchema;