const Chat = require("../models/chat");
const Message = require("../models/message");

// Allowed chat rules
const canChat = (roleA, roleB) => {

  // Admin can chat with anyone
  if (roleA === "admin" || roleB === "admin") return true;

  // Customer ↔ Service Engineer allowed
  const pair = [roleA, roleB].sort().join("-");
  if (pair === "customer-engineer") return true;

  // Vendor ↔ Manufacturer allowed
  if (pair === "manufacturer-vendor") return true;

  return false;
};
// Create/get chat
exports.getOrCreateChat = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const currentUserRole = req.user.role;

    const { targetId, targetRole } = req.body;

    if (!canChat(currentUserRole, targetRole)) {
      return res.status(403).json({
        success: false,
        message: `Chat not allowed between ${currentUserRole} and ${targetRole}`,
      });
    }

    let chat = await Chat.findOne({
      "participants.userId": { $all: [currentUserId, targetId] },
    });

    if (!chat) {
      chat = await Chat.create({
        participants: [
          { userId: currentUserId, userType: currentUserRole },
          { userId: targetId, userType: targetRole },
        ],
        lastMessage: "",
        unreadCounts: {},
      });
    }

    return res.json({ success: true, chat });

  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Send message (REST)
exports.sendMessage = async (req, res) => {
  try {
    const { chatId, text } = req.body;
    const senderId = req.user.id;
    const senderType = req.user.role;

    const chat = await Chat.findById(chatId);
    if (!chat) return res.status(404).json({ success: false, message: "Chat not found" });

    const receiver = chat.participants.find(
      (p) => p.userId.toString() !== senderId.toString()
    );

    const newMsg = await Message.create({
      chatId,
      sender: { userId: senderId, userType: senderType },
      receiver,
      message: text,
    });

    const unread = chat.unreadCounts.get(receiver.userId.toString()) || 0;
    chat.unreadCounts.set(receiver.userId.toString(), unread + 1);
    chat.lastMessage = text;

    await chat.save();

    return res.json({ success: true, message: newMsg });

  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Get chat list
exports.getUserChats = async (req, res) => {
  try {
    const userId = req.params.userId;

    const chats = await Chat.find({
      "participants.userId": userId,
    }).sort({ updatedAt: -1 });

    return res.json({ success: true, chats });

  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Get all messages of chat
exports.getMessages = async (req, res) => {
  try {
    const chatId = req.params.chatId;
    const userId = req.user.id;

    const messages = await Message.find({ chatId }).sort({ createdAt: 1 });

    // Reset unread count
    const chat = await Chat.findById(chatId);
    chat.unreadCounts.set(userId.toString(), 0);
    await chat.save();

    return res.json({ success: true, messages });

  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
