const Joi = require("joi");
const mongoose = require("mongoose");

// ✅ MongoDB ObjectId validator
const objectId = Joi.string().custom((value, helpers) => {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return helpers.message("Invalid MongoDB ObjectId");
  }
  return value;
}, "ObjectId Validation");

// ✅ Create / Get Chat
const getOrCreateChatSchema = Joi.object({
  receiverId: objectId.required()
});

// ✅ Send Message
const sendMessageSchema = Joi.object({
  chatId: objectId.required(),
  message: Joi.string().trim().min(1).max(1000).required(),
  messageType: Joi.string().valid("text", "image", "file").default("text")
});

// ✅ Params validation
const userIdParamSchema = Joi.object({
  userId: objectId.required()
});

const chatIdParamSchema = Joi.object({
  chatId: objectId.required()
});

// ✅ Pagination
const messageQuerySchema = Joi.object({
  page: Joi.number().min(1).default(1),
  limit: Joi.number().min(1).max(50).default(20)
});

module.exports = {
  getOrCreateChatSchema,
  sendMessageSchema,
  userIdParamSchema,
  chatIdParamSchema,
  messageQuerySchema
};
