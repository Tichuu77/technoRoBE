const Chat = require("../models/chat");
const Message = require("../models/message");

module.exports = (io) => {
  io.on("connection", (socket) => {
    console.log("🟢 Socket Connected:", socket.id);

    // Join personal room
    socket.on("join", (userId) => {
      socket.join(userId);
    });

    // Join chat room
    socket.on("joinChat", (chatId) => {
      socket.join(chatId);
    });

    // Send message
    socket.on("sendMessage", async (data) => {
      try {
        const { chatId, senderId, senderType, text } = data;

        const chat = await Chat.findById(chatId);
        if (!chat) return;

        const receiver = chat.participants.find(
          (p) => p.userId.toString() !== senderId.toString()
        );

        const newMsg = await Message.create({
          chatId,
          sender: { userId: senderId, userType: senderType },
          receiver,
          message: text,
        });

        chat.lastMessage = text;

        const unread = chat.unreadCounts.get(receiver.userId.toString()) || 0;
        chat.unreadCounts.set(receiver.userId.toString(), unread + 1);
        await chat.save();

        io.to(chatId).emit("newMessage", newMsg);
        io.to(receiver.userId.toString()).emit("messageNotification", newMsg);

      } catch (err) {
        console.error("❌ Socket error:", err);
      }
    });

    socket.on("disconnect", () => {
      console.log("🔴 Socket disconnected:", socket.id);
    });
  });
};
