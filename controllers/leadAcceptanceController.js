const LeadManagement = require("../models/LeadManagementModel");
const NotificationService = require("../utils/notificationService");

// Engineer Accept/Reject Lead
exports.engineerRespondToLead = async (req, res) => {
    try {
        const { id } = req.params;
        const { action, remarks } = req.body;
        const engineerId  = req.user.id // Assuming auth middleware

        const lead = await LeadManagement.findById(id)
            .populate("service", "name description")
            .populate("customer")
            .populate("assignedVendorId", "name companyName");

        if (!lead) {
            return res.status(404).json({
                success: false,
                message: "Lead not found",
            });
        }
        console.log(lead, req.body)
        // Verify this engineer is assigned to the lead
        if (lead.assignedEngineerId.toString() !== engineerId.toString()) {
            return res.status(403).json({
                success: false,
                message: "You are not assigned to this lead",
            });
        }


        // Check if already responded
        if (lead.acceptance?.engineer?.isAccepted !== null) {
            return res.status(400).json({
                success: false,
                message: "You have already responded to this lead",
            });
        }

        // Check lead status
        if (lead.status === "completed" || lead.status === "cancelled") {
            return res.status(400).json({
                success: false,
                message: `Cannot respond to ${lead.status} lead`,
            });
        }

        let updatedLead;

        if (action === "accept") {
            updatedLead = await lead.acceptByEngineer(remarks);

            // Send notification to vendor if assigned
            if (lead.assignedVendorId) {
                await NotificationService.sendToOne({
                    recipient: lead.assignedVendorId._id,
                    recipientModel: "Vendor",
                    type: "lead_updated",
                    title: "Engineer Accepted Lead",
                    message: `Engineer has accepted the lead for ${lead.service?.name}`,
                    relatedEntity: lead._id,
                    relatedEntityModel: "LeadManagement",
                    priority: "medium",
                    actionUrl: `/leads/${lead._id}`,
                    channels: { inApp: true, email: true },
                });
            }
        } else {
            updatedLead = await lead.rejectByEngineer(remarks);

            // Notify vendor and admin about rejection
            const notifications = [];

            if (lead.assignedVendorId) {
                notifications.push(
                    NotificationService.sendToOne({
                        recipient: lead.assignedVendorId._id,
                        recipientModel: "Vendor",
                        type: "lead_updated",
                        title: "Engineer Rejected Lead",
                        message: `Engineer has rejected the lead for ${lead.service?.name}. Reason: ${remarks}`,
                        relatedEntity: lead._id,
                        relatedEntityModel: "LeadManagement",
                        priority: "high",
                        actionUrl: `/leads/${lead._id}`,
                        channels: { inApp: true, email: true },
                    })
                );
            }

            // TODO: Notify admin about rejection
            await Promise.all(notifications);
        }

        res.status(200).json({
            success: true,
            message: `Lead ${action}ed successfully`,
            data: updatedLead,
        });
    } catch (error) {
        console.error("Error responding to lead:", error);
        res.status(500).json({
            success: false,
            message: "Error responding to lead",
            error: error.message,
        });
    }
};

// Vendor Accept/Reject Lead
exports.vendorRespondToLead = async (req, res) => {
    try {
        const { id } = req.params;
        const { action, remarks } = req.body;
        const { vendorId } = req.user || req.body;

        const lead = await LeadManagement.findById(id)
            .populate("service", "name description")
            .populate("customer", "name phone")
            .populate("assignedEngineerId", "name phone");

        if (!lead) {
            return res.status(404).json({
                success: false,
                message: "Lead not found",
            });
        }

        // Verify this vendor is assigned to the lead
        if (lead.assignedVendorId?.toString() !== vendorId) {
            return res.status(403).json({
                success: false,
                message: "You are not assigned to this lead",
            });
        }

        // Check if already responded
        if (lead.acceptance?.vendor?.isAccepted !== null) {
            return res.status(400).json({
                success: false,
                message: "You have already responded to this lead",
            });
        }

        // Check lead status
        if (lead.status === "completed" || lead.status === "cancelled") {
            return res.status(400).json({
                success: false,
                message: `Cannot respond to ${lead.status} lead`,
            });
        }

        let updatedLead;

        if (action === "accept") {
            updatedLead = await lead.acceptByVendor(remarks);

            // Send notification to engineer if assigned
            if (lead.assignedEngineerId) {
                await NotificationService.sendToOne({
                    recipient: lead.assignedEngineerId._id,
                    recipientModel: "ServiceEngineer",
                    type: "lead_updated",
                    title: "Vendor Accepted Lead",
                    message: `Vendor has accepted the lead for ${lead.service?.name}`,
                    relatedEntity: lead._id,
                    relatedEntityModel: "LeadManagement",
                    priority: "medium",
                    actionUrl: `/leads/${lead._id}`,
                    channels: { inApp: true, email: true },
                });
            }
        } else {
            updatedLead = await lead.rejectByVendor(remarks);

            // Notify engineer and admin about rejection
            if (lead.assignedEngineerId) {
                await NotificationService.sendToOne({
                    recipient: lead.assignedEngineerId._id,
                    recipientModel: "ServiceEngineer",
                    type: "lead_updated",
                    title: "Vendor Rejected Lead",
                    message: `Vendor has rejected the lead for ${lead.service?.name}. Reason: ${remarks}`,
                    relatedEntity: lead._id,
                    relatedEntityModel: "LeadManagement",
                    priority: "high",
                    actionUrl: `/leads/${lead._id}`,
                    channels: { inApp: true, email: true },
                });
            }
        }

        res.status(200).json({
            success: true,
            message: `Lead ${action}ed successfully`,
            data: updatedLead,
        });
    } catch (error) {
        console.error("Error responding to lead:", error);
        res.status(500).json({
            success: false,
            message: "Error responding to lead",
            error: error.message,
        });
    }
};

// Admin Override (Force Accept/Reject)
exports.adminOverrideLead = async (req, res) => {
    try {
        const { id } = req.params;
        const { action, remarks, adminId } = req.body;

        const lead = await LeadManagement.findById(id)
            .populate("service", "name")
            .populate("customer", "name")
            .populate("assignedEngineerId", "name")
            .populate("assignedVendorId", "name");

        if (!lead) {
            return res.status(404).json({
                success: false,
                message: "Lead not found",
            });
        }

        const updatedLead = await lead.adminOverride(adminId, action, remarks);

        // Send notifications to engineer and vendor
        const notifications = [];

        if (lead.assignedEngineerId) {
            notifications.push(
                NotificationService.sendToOne({
                    recipient: lead.assignedEngineerId._id,
                    recipientModel: "ServiceEngineer",
                    type: "lead_updated",
                    title: `Admin Override: Lead ${action === "accept" ? "Accepted" : "Rejected"}`,
                    message: `Admin has ${action}ed the lead for ${lead.service?.name}. ${remarks}`,
                    relatedEntity: lead._id,
                    relatedEntityModel: "LeadManagement",
                    priority: "urgent",
                    actionUrl: `/leads/${lead._id}`,
                    channels: { inApp: true, email: true, push: true },
                })
            );
        }

        if (lead.assignedVendorId) {
            notifications.push(
                NotificationService.sendToOne({
                    recipient: lead.assignedVendorId._id,
                    recipientModel: "Vendor",
                    type: "lead_updated",
                    title: `Admin Override: Lead ${action === "accept" ? "Accepted" : "Rejected"}`,
                    message: `Admin has ${action}ed the lead for ${lead.service?.name}. ${remarks}`,
                    relatedEntity: lead._id,
                    relatedEntityModel: "LeadManagement",
                    priority: "urgent",
                    actionUrl: `/leads/${lead._id}`,
                    channels: { inApp: true, email: true },
                })
            );
        }

        await Promise.all(notifications);

        res.status(200).json({
            success: true,
            message: `Lead ${action}ed by admin successfully`,
            data: updatedLead,
        });
    } catch (error) {
        console.error("Error in admin override:", error);
        res.status(500).json({
            success: false,
            message: "Error processing admin override",
            error: error.message,
        });
    }
};

// Get Pending Response Leads for Engineer
exports.getPendingResponseLeads = async (req, res) => {
    try {
        const { engineerId } = req.params;

        const leads = await LeadManagement.find({
            assignedEngineerId: engineerId,
            "acceptance.engineer.isAccepted": null,
            status: { $nin: ["completed", "cancelled", "rejected"] },
        })
            .populate("service", "name description category")
            .populate("customer", "name phone address")
            .populate("assignedVendorId", "name businessName")
            .sort({ createdAt: -1 })
            .lean();

        res.status(200).json({
            success: true,
            count: leads.length,
            data: leads,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching pending leads",
            error: error.message,
        });
    }
};

// Get Acceptance History
exports.getLeadAcceptanceHistory = async (req, res) => {
    try {
        const { id } = req.params;

        const lead = await LeadManagement.findById(id)
            .populate("assignedEngineerId", "name phone email")
            .populate("assignedVendorId", "name businessName phone")
            .populate("acceptance.admin.overriddenBy", "name email")
            .populate("rejectedBy.userId", "name email")
            .lean();

        if (!lead) {
            return res.status(404).json({
                success: false,
                message: "Lead not found",
            });
        }

        const history = {
            leadId: lead._id,
            currentStatus: lead.status,
            isAccepted: lead.isAccepted,
            acceptanceStatus: lead.acceptanceStatus,
            engineer: lead.acceptance?.engineer || null,
            vendor: lead.acceptance?.vendor || null,
            admin: lead.acceptance?.admin || null,
            rejectionInfo: lead.rejectedBy || null,
        };

        res.status(200).json({
            success: true,
            data: history,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching acceptance history",
            error: error.message,
        });
    }
};