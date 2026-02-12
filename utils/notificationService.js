const Notification = require("../models/Notification");

class NotificationService {
  /**
   * Send notification to a single recipient
   */
  static async sendToOne({
    recipient,
    recipientModel,
    type,
    title,
    message,
    relatedEntity = null,
    relatedEntityModel = null,
    metadata = {},
    priority = "medium",
    actionUrl = null,
    channels = { inApp: true, email: false, sms: false, push: false },
    expiresAt = null,
    sender = null,
    senderModel = null,
  }) {
    try {
      const notification = await Notification.create({
        recipient,
        recipientModel,
        type,
        title,
        message,
        relatedEntity,
        relatedEntityModel,
        metadata,
        priority,
        actionUrl,
        channels,
        expiresAt,
        sender,
        senderModel,
      });

      // Here you can add logic to send email, SMS, push notifications
      // if (channels.email) await this.sendEmail(notification);
      // if (channels.sms) await this.sendSMS(notification);
      // if (channels.push) await this.sendPushNotification(notification);

      return notification;
    } catch (error) {
      console.error("Error sending notification:", error);
      throw error;
    }
  }

  /**
   * Send notification to multiple recipients
   */
  static async sendToMany(recipients, notificationData) {
    try {
      return await Notification.createBulk(recipients, notificationData);
    } catch (error) {
      console.error("Error sending bulk notifications:", error);
      throw error;
    }
  }

  /**
   * Send new lead notification to engineer
   */
  static async notifyNewLead(lead, engineer) {
    return await this.sendToOne({
      recipient: engineer._id,
      recipientModel: "ServiceEngineer",
      type: "new_lead",
      title: "New Lead Assigned",
      message: `You have been assigned a new lead for ${lead.service?.name || "service"}`,
      relatedEntity: lead._id,
      relatedEntityModel: "LeadManagement",
      priority: "high",
      actionUrl: `/leads/${lead._id}`,
      metadata: {
        leadId: lead._id,
        serviceName: lead.service?.name,
        customerName: lead.customer?.name,
        serviceDate: lead.serviceDate,
      },
      channels: {
        inApp: true,
        email: true,
        sms: false,
        push: true,
      },
    });
  }

  /**
   * Send lead assignment notification
   */
  static async notifyLeadAssignment(lead, engineer, vendor = null) {
    const notifications = [];

    // Notify engineer
    if (engineer) {
      notifications.push(
        await this.sendToOne({
          recipient: engineer._id,
          recipientModel: "ServiceEngineer",
          type: "lead_assigned",
          title: "Lead Assigned to You",
          message: `Lead #${lead._id} has been assigned to you. Service date: ${lead.serviceDate}`,
          relatedEntity: lead._id,
          relatedEntityModel: "LeadManagement",
          priority: "high",
          actionUrl: `/leads/${lead._id}`,
          metadata: {
            leadId: lead._id,
            serviceDate: lead.serviceDate,
            serviceTime: lead.serviceTime,
          },
          channels: { inApp: true, email: true, push: true },
        })
      );
    }

    // Notify vendor
    if (vendor) {
      notifications.push(
        await this.sendToOne({
          recipient: vendor._id,
          recipientModel: "Vendor",
          type: "lead_assigned",
          title: "New Lead Assignment",
          message: `A new lead has been assigned with your engineer`,
          relatedEntity: lead._id,
          relatedEntityModel: "LeadManagement",
          priority: "medium",
          actionUrl: `/leads/${lead._id}`,
          channels: { inApp: true, email: true },
        })
      );
    }

    return notifications;
  }

  /**
   * Send inventory request notification
   */
  static async notifyInventoryRequest(request, vendor) {
    return await this.sendToOne({
      recipient: vendor._id,
      recipientModel: "Vendor",
      type: "inventory_request",
      title: "New Inventory Request",
      message: `${request.engineer?.name} requested ${request.quantityRequested} units of ${request.item?.name}`,
      relatedEntity: request._id,
      relatedEntityModel: "InventoryRequest",
      priority: request.priority === "urgent" ? "urgent" : "high",
      actionUrl: `/inventory-requests/${request._id}`,
      metadata: {
        requestId: request._id,
        engineerName: request.engineer?.name,
        itemName: request.item?.name,
        quantity: request.quantityRequested,
      },
      channels: { inApp: true, email: true, push: true },
    });
  }

  /**
   * Send inventory approval notification to engineer
   */
  static async notifyInventoryApproval(request, isApproved) {
    const type = isApproved ? "inventory_approved" : "inventory_rejected";
    const title = isApproved ? "Request Approved" : "Request Rejected";
    const message = isApproved
      ? `Your request for ${request.quantityApproved} units of ${request.item?.name} has been approved`
      : `Your request for ${request.item?.name} has been rejected. Reason: ${request.remarks}`;

    return await this.sendToOne({
      recipient: request.engineer,
      recipientModel: "ServiceEngineer",
      type,
      title,
      message,
      relatedEntity: request._id,
      relatedEntityModel: "InventoryRequest",
      priority: "medium",
      actionUrl: `/inventory-requests/${request._id}`,
      metadata: {
        requestId: request._id,
        itemName: request.item?.name,
        quantityApproved: request.quantityApproved,
        status: request.status,
      },
      channels: { inApp: true, email: true, push: true },
    });
  }

  /**
   * Send low stock alert to vendor/admin
   */
  static async notifyLowStock(product, recipients) {
    return await this.sendToMany(recipients, {
      type: "low_stock_alert",
      title: "Low Stock Alert",
      message: `${product.name} is running low on stock. Current stock: ${product.stock}`,
      relatedEntity: product._id,
      relatedEntityModel: "Product",
      priority: "high",
      actionUrl: `/products/${product._id}`,
      metadata: {
        productId: product._id,
        productName: product.name,
        currentStock: product.stock,
      },
      channels: { inApp: true, email: true },
    });
  }

  /**
   * Send service reminder
   */
  static async notifyServiceReminder(service, customer) {
    return await this.sendToOne({
      recipient: customer._id,
      recipientModel: "Customer",
      type: "service_reminder",
      title: "Service Reminder",
      message: `Reminder: Your ${service.name} is scheduled for tomorrow`,
      relatedEntity: service._id,
      relatedEntityModel: "Service",
      priority: "medium",
      actionUrl: `/services/${service._id}`,
      channels: { inApp: true, email: true, sms: true },
    });
  }

  /**
   * Broadcast announcement to all users of a specific type
   */
  static async broadcastAnnouncement(recipientModel, title, message, priority = "low") {
    // This would need to fetch all users of the specific model
    // and create notifications for them
    const Model = mongoose.model(recipientModel);
    const recipients = await Model.find({ status: "active" }).select("_id");

    return await this.sendToMany(
      recipients.map((r) => ({ id: r._id, model: recipientModel })),
      {
        type: "announcement",
        title,
        message,
        priority,
        channels: { inApp: true, email: true },
      }
    );
  }
}

module.exports = NotificationService;