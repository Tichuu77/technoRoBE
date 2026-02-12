const Joi = require('joi');

const createServiceSchema = Joi.object({
    category: Joi.string()
        .valid("Service", "AMC" ,"Repairing" ,"Installation-Uninstallation")
        .required()
        .messages({
            'any.required': 'Category is required',
            'any.only': 'Category must be either Service or AMC'
        }),

    name: Joi.string()
        .min(3)
        .max(100)
        .required()
        .messages({
            'string.min': 'Name must be at least 3 characters long',
            'string.max': 'Name cannot exceed 100 characters',
            'any.required': 'Name is required'
        }),

    price: Joi.string()
        .pattern(/^\d+(\.\d{1,2})?$/)
        .required()
        .messages({
            'string.pattern.base': 'Price must be a valid number',
            'any.required': 'Price is required'
        }),

    warranty: Joi.string()
        .pattern(/^\d+$/)
        .optional()
        .allow('')
        .messages({
            'string.pattern.base': 'Warranty must be a number (months)'
        }),

    discount: Joi.string()
        .pattern(/^\d+(\.\d{1,2})?$/)
        .optional()
        .allow('')
        .messages({
            'string.pattern.base': 'Discount must be a valid number'
        }),

    description: Joi.string()
        .max(1000)
        .optional()
        .allow('')
        .messages({
            'string.max': 'Description cannot exceed 1000 characters'
        }),

    images: Joi.array()
        .items(Joi.string().uri())
        .optional()
        .messages({
            'string.uri': 'Each image must be a valid URL'
        }),
        includedItems: Joi.alternatives().try(
            Joi.array().items(Joi.string()),
            Joi.string()
          ).optional(),
        });

const updateServiceSchema = Joi.object({
    category: Joi.string()
        .valid("Service", "AMC" ,"Repairing" ,"Installation-Uninstallation")
        .optional(),

    name: Joi.string()
        .min(3)
        .max(100)
        .optional(),

    price: Joi.string()
        .pattern(/^\d+(\.\d{1,2})?$/)
        .optional(),

    warranty: Joi.string()
        .pattern(/^\d+$/)
        .optional()
        .allow(''),

    discount: Joi.string()
        .pattern(/^\d+(\.\d{1,2})?$/)
        .optional()
        .allow(''),

    description: Joi.string()
        .max(1000)
        .optional()
        .allow(''),

    exstingImgUrls: Joi.string()

        .optional()
}).min(1);

const idParamSchema = Joi.object({
    id: Joi.string()
        .pattern(/^[0-9a-fA-F]{24}$/)
        .required()
        .messages({
            'string.pattern.base': 'Invalid service ID format'
        })
});

const querySchema = Joi.object({
    category: Joi.string().valid('Service', 'AMC').optional(),
    search: Joi.string().optional(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    sortBy: Joi.string().valid('name', 'price', 'createdAt').default('createdAt'),
    sortOrder: Joi.string().valid('asc', 'desc').default('desc')
});

module.exports = {
    createServiceSchema,
    updateServiceSchema,
    idParamSchema,
    querySchema
};
