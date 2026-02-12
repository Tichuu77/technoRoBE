const Joi = require("joi");

exports.orderValidation = Joi.object({




    items: Joi.array()
        .items(
            Joi.object({
                productId: Joi.string().required(),
                name: Joi.string().optional(),
                quantity: Joi.number().min(1).default(1),
                // price: Joi.number().min(0).required(),
                discount: Joi.number().min(0).default(0),
            })
        )
        .default([]),

    services: Joi.array()
        .items(
            Joi.object({
                serviceId: Joi.string().required(),
                name: Joi.string().optional(),
                quantity: Joi.number().min(1).default(1),
                price: Joi.number().min(0).required(),
                discount: Joi.number().min(0).default(0),
            })
        )
        .default([]),

    shippingAddress: Joi.object({
        fullName: Joi.string().required(),
        phone: Joi.string().required(),
        addressLine1: Joi.string().required(),
        addressLine2: Joi.string().allow("").optional(),
        city: Joi.string().required(),
        state: Joi.string().required(),
        pincode: Joi.string().required(),
    }).required(),

    payment: Joi.object({
        method: Joi.string()
            .valid(
                'COD', 'Online', 'UPI', 'Card', 'Wallet'
            )




            .required(),
        status: Joi.string()
            .valid('Pending', 'Completed', 'Failed', 'Refunded', 'Partially Refunded')
            .default("Pending"),
        transactionId: Joi.string().allow(null, ""),
        paidAt: Joi.date().optional(),
    }).required(),

    taxesAndFees: Joi.number().min(0).default(0),
    shippingCost: Joi.number().min(0).default(0),

    notes: Joi.string().max(500).allow("").optional(),
});
