const Query = require("../models/queryModel");
const AdminNotification = require("../models/adminNotificationModel");

// ============================================
// NOTIFY ADMIN WHEN NEW QUERY IS RAISED
// ============================================
const notifyAdminNewQuery = async (query) => {
  try {
    await AdminNotification.create({
      title: "New Query Raised",
      message: `Engineer ${query.engineerName} raised a new query: "${query.subject}". Category: ${query.category}, Priority: ${query.priority}`,
      notificationType: "query",
      queryId: query._id,
      userId: query.engineerId,
      isRead: false,
    });
  } catch (error) {
    console.error("Error notifying admin:", error);
  }
};

// ============================================
// NOTIFY ENGINEER WHEN VENDOR/ADMIN RESPONDS
// ============================================
const notifyEngineerResponse = async (query, message, senderName) => {
  try {
    // You can implement push notification, email, or SMS here
    console.log(`Notify Engineer ${query.engineerName}: ${senderName} responded to your query "${query.subject}"`);
    
    // Example: Create in-app notification for engineer
    // await EngineerNotification.create({
    //   engineerId: query.engineerId,
    //   title: "New Response to Your Query",
    //   message: `${senderName} responded: "${message.substring(0, 50)}..."`,
    //   queryId: query._id,
    //   isRead: false,
    // });
  } catch (error) {
    console.error("Error notifying engineer:", error);
  }
};

// ============================================
// NOTIFY VENDOR/ADMIN WHEN ENGINEER SENDS MESSAGE
// ============================================
const notifyVendorMessage = async (query, message) => {
  try {
    if (query.vendorId) {
      await AdminNotification.create({
        title: "New Message in Query",
        message: `Engineer ${query.engineerName} sent a message in query "${query.subject}": "${message.substring(0, 50)}..."`,
        notificationType: "query",
        queryId: query._id,
        userId: query.engineerId,
        isRead: false,
      });
    }
  } catch (error) {
    console.error("Error notifying vendor:", error);
  }
};

// ============================================
// NOTIFY ENGINEER WHEN QUERY STATUS CHANGES
// ============================================
const notifyStatusChange = async (query, newStatus) => {
  try {
    const statusMessages = {
      "In Progress": "Your query is now being reviewed",
      "Resolved": "Your query has been resolved",
      "Closed": "Your query has been closed",
      "Reopened": "Your query has been reopened",
    };

    console.log(`Notify Engineer ${query.engineerName}: ${statusMessages[newStatus]}`);
    
    // Implement notification logic here
  } catch (error) {
    console.error("Error notifying status change:", error);
  }
};

// ============================================
// GET UNREAD MESSAGE COUNT
// ============================================
const getUnreadCount = async (userId, userRole) => {
  try {
    let filter = { isDeleted: false };

    if (userRole === "Engineer") {
      filter.engineerId = userId;
      filter["unreadCount.engineer"] = { $gt: 0 };
    } else if (userRole === "Vendor") {
      filter.vendorId = userId;
      filter["unreadCount.vendor"] = { $gt: 0 };
    } else if (userRole === "Admin") {
      filter["unreadCount.vendor"] = { $gt: 0 };
    }

    const queries = await Query.find(filter).select("queryId unreadCount");
    
    const totalUnread = queries.reduce((sum, query) => {
      return sum + (userRole === "Engineer" ? query.unreadCount.engineer : query.unreadCount.vendor);
    }, 0);

    return {
      totalUnread,
      queries,
    };
  } catch (error) {
    console.error("Error getting unread count:", error);
    return { totalUnread: 0, queries: [] };
  }
};

// ============================================
// SEND EMAIL NOTIFICATION (Optional)
// ============================================
const sendEmailNotification = async (to, subject, message) => {
  try {
    // Implement email sending logic here using nodemailer or similar
    console.log(`Email sent to ${to}: ${subject}`);
    
    // Example with nodemailer:
    // const transporter = nodemailer.createTransport({...});
    // await transporter.sendMail({
    //   from: process.env.EMAIL_FROM,
    //   to,
    //   subject,
    //   html: message,
    // });
  } catch (error) {
    console.error("Error sending email:", error);
  }
};

module.exports = {
  notifyAdminNewQuery,
  notifyEngineerResponse,
  notifyVendorMessage,
  notifyStatusChange,
  getUnreadCount,
  sendEmailNotification,
};