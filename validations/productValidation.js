const Joi = require("joi");

const productValidation = {
    // Create Product Validation
    createProduct: Joi.object({
        brand: Joi.string().trim().required().messages({
            "string.empty": "Brand name is required",
            "any.required": "Brand name is required",
        }),
        category: Joi.string()
            .valid(
                "Spare Parts",
                "Water Purifier",
                "Water Softener",
                "RO Plant",
                "Water Ionizer"
            )
            .required()
            .messages({
                "any.only": "Invalid category selected",
                "any.required": "Category is required",
            }),
        name: Joi.string().trim().min(3).max(200).required().messages({
            "string.empty": "Product name is required",
            "string.min": "Product name must be at least 3 characters",
            "string.max": "Product name cannot exceed 200 characters",
            "any.required": "Product name is required",
        }),
        color: Joi.string().trim().required().messages({
            "string.empty": "Color is required",
            "any.required": "Color is required",
        }),
        stock: Joi.number().integer().min(0).required().messages({
            "number.base": "Stock must be a number",
            "number.min": "Stock cannot be negative",
            "any.required": "Stock quantity is required",
        }),
        warrantyPeriod: Joi.number().integer().min(0).required().messages({
            "number.base": "Warranty period must be a number",
            "number.min": "Warranty period cannot be negative",
            "any.required": "Warranty period is required",
        }),
        price: Joi.number().min(0).required().messages({
            "number.base": "Price must be a number",
            "number.min": "Price cannot be negative",
            "any.required": "Price is required",
        }),
        discountPercent: Joi.number().min(0).max(100).default(0).messages({
            "number.base": "Discount percent must be a number",
            "number.min": "Discount percent cannot be negative",
            "number.max": "Discount percent cannot exceed 100",
        }),
        material: Joi.string().trim().required().messages({
            "string.empty": "Material is required",
            "any.required": "Material is required",
        }),
        // images: Joi.array().items(Joi.string().uri()).min(1).required().messages({
        //   "array.min": "At least one product image is required",
        //   "any.required": "Product images are required",
        // }),
        description: Joi.string().trim().max(2000).allow("").messages({
            "string.max": "Description cannot exceed 2000 characters",
        }),
        addedBy: Joi.string().hex().length(24).optional(),
        addedByModal: Joi.string().optional(),

        offers: Joi.array().items(Joi.string().trim()).default([]),
        isActive: Joi.boolean().default(true),
        isFeatured: Joi.boolean().default(false),
    }),

    // Update Product Validation
    updateProduct: Joi.object({
        brand: Joi.string().trim().messages({
            "string.empty": "Brand name cannot be empty",
        }),
        category: Joi.string()
            .valid(
                "Spare Parts",
                "Water Purifier",
                "Water Softener",
                "RO Plant",
                "Water Ionizer"
            )
            .messages({
                "any.only": "Invalid category selected",
            }),
        name: Joi.string().trim().min(3).max(200).messages({
            "string.min": "Product name must be at least 3 characters",
            "string.max": "Product name cannot exceed 200 characters",
        }),
        color: Joi.string().trim().messages({
            "string.empty": "Color cannot be empty",
        }),
        stock: Joi.number().integer().min(0).messages({
            "number.base": "Stock must be a number",
            "number.min": "Stock cannot be negative",
        }),
        warrantyPeriod: Joi.number().integer().min(0).messages({
            "number.base": "Warranty period must be a number",
            "number.min": "Warranty period cannot be negative",
        }),
        price: Joi.number().min(0).messages({
            "number.base": "Price must be a number",
            "number.min": "Price cannot be negative",
        }),
        discountPercent: Joi.number().min(0).max(100).messages({
            "number.base": "Discount percent must be a number",
            "number.min": "Discount percent cannot be negative",
            "number.max": "Discount percent cannot exceed 100",
        }),
        material: Joi.string().trim().messages({
            "string.empty": "Material cannot be empty",
        }),
        exstingImgUrls: Joi.string()

            .optional(),
        description: Joi.string().trim().max(2000).allow("").messages({
            "string.max": "Description cannot exceed 2000 characters",
        }),
        offers: Joi.array().items(Joi.string().trim()),
        rating: Joi.number().min(0).max(5).messages({
            "number.min": "Rating cannot be negative",
            "number.max": "Rating cannot exceed 5",
        }),
        reviews: Joi.number().integer().min(0).messages({
            "number.min": "Review count cannot be negative",
        }),
        addedBy: Joi.string().hex().length(24).optional(),
        addedByModal: Joi.string().optional(),

        isActive: Joi.boolean(),
        isFeatured: Joi.boolean(),
    }).min(1),

    // Query/Filter Validation
    getProducts: Joi.object({
        category: Joi.string().valid(
            "Spare Parts",
            "Water Purifier",
            "Water Softener",
            "RO Plant",
            "Water Ionizer"
        ),
        brand: Joi.string().trim(),
        minPrice: Joi.number().min(0),
        maxPrice: Joi.number().min(0),
        isActive: Joi.boolean(),
        isFeatured: Joi.boolean(),
        search: Joi.string().trim(),
        page: Joi.number().integer().min(1).default(1),
        limit: Joi.number().integer().min(1).max(100).default(10),
        sortBy: Joi.string()
            .valid("price", "rating", "createdAt", "name")
            .default("createdAt"),
        sortOrder: Joi.string().valid("asc", "desc").default("desc"),
    }),

    // ID Validation
    productId: Joi.object({
        id: Joi.string()
            .pattern(/^[0-9a-fA-F]{24}$/)
            .required()
            .messages({
                "string.pattern.base": "Invalid product ID format",
                "any.required": "Product ID is required",
            }),
    }),
};




module.exports = productValidation;