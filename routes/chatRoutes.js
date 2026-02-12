const express = require("express");
const router = express.Router();
const { authenticate } = require("../middlewares/authMiddleware");

const {
  getOrCreateChat,
  sendMessage,
  getUserChats,
  getMessages,
} = require("../controllers/chatController");

const {validateRequest,validateParams,validateQuery}=require("../middlewares/validateRequest");
const chatValidation=require("../validations/chatValidation");

router.post("/chat", authenticate,validateRequest({body:chatValidation.getOrCreateChatSchema}), getOrCreateChat);
router.post("/message", authenticate,validateRequest({body:chatValidation.sendMessageSchema}), sendMessage);
router.get("/chats/:userId",validateParams({body:chatValidation.userIdParamSchema}), authenticate, getUserChats);
router.get("/messages/:chatId", authenticate,validateParams(chatValidation.chatIdParamSchema),validateQuery(chatValidation.messageQuerySchema), getMessages);

module.exports = router;
