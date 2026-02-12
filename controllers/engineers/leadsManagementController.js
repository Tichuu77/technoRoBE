// controllers/leadManagementController.js
const LeadManagement = require("../../models/LeadManagementModel");
const ServiceEngineer = require("../../models/serviceEngineerModel")
const Joi = require("joi");
const NotificationService = require("../../utils/notificationService");
const vendorModel = require("../../models/vendorModel");
const uploadToCloudinary = require("../../utils/cloudinary");



exports.getAllLeads = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            search = "",
            status,
            startDate,
            endDate,
        } = req.query;

        const filter = {};
        const engineerId = req.user.id

        // ✅ Status filter
        if (status) filter.status = status;



        // ✅ Engineer filter
        if (engineerId) filter.assignedEngineerId = engineerId;

        // ✅ Date filter (single date or range)
        if (startDate && endDate) {
            filter.serviceDate = {
                $gte: new Date(startDate),
                $lte: new Date(endDate),
            };
        } else if (startDate) {
            filter.serviceDate = { $gte: new Date(startDate) };
        } else if (endDate) {
            filter.serviceDate = { $lte: new Date(endDate) };
        }

        // ✅ Search logic (in customer name, service name, or remarks)
        if (search) {
            const regex = new RegExp(search, "i");
            filter.$or = [
                { remarks: regex },
                { status: regex },
            ];
        }

        // ✅ Pagination setup
        const skip = (Number(page) - 1) * Number(limit);

        // ✅ Parallel count + data fetch
        const [total, leads] = await Promise.all([
            LeadManagement.countDocuments(filter),

            LeadManagement.find(filter)
                .populate("service")
                .populate("customer")
                .populate("assignedEngineerId")
                .populate("assignedVendorId")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(Number(limit))
        ]);

        // ✅ Send response
        res.status(200).json({
            success: true,
            currentPage: Number(page),
            totalPages: Math.ceil(total / Number(limit)),
            totalRecords: total,
            count: leads.length,
            data: leads,
        });
    } catch (error) {
        console.error("Error in getAllLeads:", error);
        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message,
        });
    }
};



exports.getLeadById = async (req, res) => {
    try {
        const lead = await LeadManagement.findById(req.params.id)
            .populate("service")
            .populate("customer")
            .populate("assignedEngineerId")
            .populate("assignedVendorId")
            .populate("acceptance.admin.overriddenBy"); // optional if you want admin details too

        if (!lead)
            return res.status(404).json({
                success: false,
                message: "Lead not found",
            });

        res.status(200).json({
            success: true,
            data: lead,
        });
    } catch (error) {
        console.error("Error fetching lead by ID:", error);
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


// exports.deleteLead = async (req, res) => {
//     try {
//         const lead = await LeadManagement.findByIdAndDelete(req.params.id);
//         if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });
//         res.json({ success: true, message: "Lead deleted successfully" });
//     } catch (error) {
//         res.status(500).json({ success: false, message: error.message });
//     }
// };


const parseServiceDate = (dateString) => {
    const ddmmyyyyRegex = /^(\d{2})\/(\d{2})\/(\d{4})$/;
    const match = dateString.match(ddmmyyyyRegex);

    if (match) {
        const [, day, month, year] = match;
        return new Date(`${year}-${month}-${day}`);
    }

    return new Date(dateString);
};

// Helper function to format service time
const formatServiceTime = (timeString) => {
    return timeString
        .toLowerCase()
        .replace(/\s+/g, " ")
        .replace(/(\d+)\s*(am|pm)/gi, "$1$2")
        .replace(/\s*-\s*/g, " - ")
        .trim();
};




exports.uploadSignature = async (req, res) => {
    try {
        const { leadId } = req.params;

        // Validate ID
        if (!leadId) {
            return res.status(400).json({
                success: false,
                message: "Lead ID is required",
            });
        }

        // Check if lead exists
        const lead = await LeadManagement.findById(leadId);
        if (!lead) {
            return res.status(404).json({
                success: false,
                message: "Lead not found",
            });
        }

        // Only completed leads can have signatures
        if (lead.status !== "completed") {
            return res.status(400).json({
                success: false,
                message: "Lead is not completed yet",
            });
        }

        // Validate file
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Signature image is required",
            });
        }

        // Upload to Cloudinary
        const upload = await uploadToCloudinary(req.file.path, req.file.originalname);

        if (!upload || !upload.secure_url) {
            return res.status(500).json({
                success: false,
                message: "Failed to upload signature to Cloudinary",
            });
        }

        // Save signature URL in lead
        lead.signature = upload.secure_url;
        await lead.save({ validateBeforeSave: false });

        res.status(200).json({
            success: true,
            message: "Signature uploaded successfully",
            lead,
        });
    } catch (err) {
        console.error("Error uploading signature:", err);
        res.status(500).json({
            success: false,
            message: "Server error while uploading signature",
            error: err.message,
        });
    }
};


exports.uploadFeedback = async (req, res) => {
    try {
        const { leadId } = req.params;
        const { feedback } = req.body; // feedback text and rating (1–5 for example)

        // 1️⃣ Find the lead
        const lead = await LeadManagement.findById(leadId);
        if (!lead) {
            return res.status(404).json({
                success: false,
                message: "Lead not found",
            });
        }

        // 2️⃣ Ensure the lead is completed
        if (lead.status !== "completed") {
            return res.status(400).json({
                success: false,
                message: "Lead not completed yet",
            });
        }


        // 5️⃣ Save feedback if provided
        if (feedback) lead.feedback = feedback;


        await lead.save({ validateBeforeSave: false });

        res.json({
            success: true,
            message: "feedback uploaded successfully",
            lead,
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: "Error uploading  and feedback",
            error: err.message,
        });
    }
};

// 📘 Joi schema for updating status
const statusSchema = Joi.object({
    status: Joi.string().valid("new", "progress", "complete").required(),
});

// 📘 Joi schema for adding remark
const remarkSchema = Joi.object({
    remarks: Joi.string().min(3).max(300).required(),
});

// ✅ API 1: Change Lead Status
exports.updateLeadStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, remarks } = req.body;

        const lead = await LeadManagement.findById(id)
            .populate("service", "name description price")
            .populate("customer", "name phone email address")
            .populate("assignedEngineerId", "name phone email skills")
            .populate("assignedVendorId", "name phone email companyName");

        if (!lead) {
            return res.status(404).json({
                success: false,
                message: "Lead not found",
            });
        }

        const oldStatus = lead.status;
        lead.status = status;
        if (remarks) lead.remarks = remarks;
        await lead.save();

        // Send notifications based on status change
        if (status === "completed" && lead.assignedEngineerId) {
            await NotificationService.sendToOne({
                recipient: lead.assignedEngineerId._id,
                recipientModel: "ServiceEngineer",
                type: "lead_completed",
                title: "Lead Completed",
                message: `Lead for ${lead.service?.name} has been marked as completed`,
                relatedEntity: lead._id,
                relatedEntityModel: "LeadManagement",
                priority: "low",
                actionUrl: `/leads/${lead._id}`,
                channels: { inApp: true, email: true },
            });

            // Notify vendor
            if (lead.assignedVendorId) {
                await NotificationService.sendToOne({
                    recipient: lead.assignedVendorId._id,
                    recipientModel: "Vendor",
                    type: "lead_completed",
                    title: "Lead Completed",
                    message: `Lead for ${lead.service?.name} has been completed by ${lead.assignedEngineerId?.name}`,
                    relatedEntity: lead._id,
                    relatedEntityModel: "LeadManagement",
                    priority: "low",
                    actionUrl: `/leads/${lead._id}`,
                    channels: { inApp: true, email: true },
                });
            }
        }

        if (status === "cancelled") {
            // Notify all involved parties
            const notifications = [];

            if (lead.assignedEngineerId) {
                notifications.push(
                    NotificationService.sendToOne({
                        recipient: lead.assignedEngineerId._id,
                        recipientModel: "ServiceEngineer",
                        type: "lead_cancelled",
                        title: "Lead Cancelled",
                        message: `Lead for ${lead.service?.name} has been cancelled. Reason: ${remarks || "Not specified"}`,
                        relatedEntity: lead._id,
                        relatedEntityModel: "LeadManagement",
                        priority: "medium",
                        actionUrl: `/leads/${lead._id}`,
                        channels: { inApp: true, email: true },
                    })
                );
            }

            if (lead.assignedVendorId) {
                notifications.push(
                    NotificationService.sendToOne({
                        recipient: lead.assignedVendorId._id,
                        recipientModel: "Vendor",
                        type: "lead_cancelled",
                        title: "Lead Cancelled",
                        message: `Lead for ${lead.service?.name} has been cancelled`,
                        relatedEntity: lead._id,
                        relatedEntityModel: "LeadManagement",
                        priority: "medium",
                        actionUrl: `/leads/${lead._id}`,
                        channels: { inApp: true, email: true },
                    })
                );
            }

            await Promise.all(notifications);
        }

        res.json({
            success: true,
            message: "Lead status updated successfully",
            data: lead,
        });
    } catch (error) {
        console.error("Error updating lead status:", error);
        res.status(500).json({
            success: false,
            message: "Error updating lead status",
            error: error.message,
        });
    }
};
// ✅ API 2: Add Remark
exports.addLeadRemark = async (req, res) => {
    try {
        const { error } = remarkSchema.validate(req.body, { abortEarly: false });
        if (error)
            return res.status(400).json({
                success: false,
                message: "Validation error",
                errors: error.details.map((d) => d.message),
            });

        const { id } = req.params;
        const { remarks } = req.body;

        const lead = await LeadManagement.findByIdAndUpdate(
            id,
            { remarks },
            { new: true }
        )
            .populate("service", "name price")
            .populate("customer", "name phone")
            .populate("assignedEngineerId", "name")
            .populate("assignedVendorId", "name");

        if (!lead)
            return res
                .status(404)
                .json({ success: false, message: "Lead not found" });

        res.json({ success: true, message: "Remark added successfully", data: lead });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
exports.acceptLead = async (req, res) => {
    try {
      const { leadId, engineerId } = req.body;
  
      const lead = await LeadManagement.findById(leadId);
      if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });
  
      if (lead.assignedEngineerId.toString() !== engineerId)
        return res.status(400).json({ success: false, message: "This lead is not assigned to you" });
  
      lead.acceptance.engineer.isAccepted = true;
      lead.status = "accepted";
  
      await lead.save({ validateBeforeSave: false });
  
      res.json({ success: true, message: "Lead accepted successfully", data: lead });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  };
  
  exports.rejectLead = async (req, res) => {
    try {
      const { leadId, engineerId, reason } = req.body;
  
      const lead = await LeadManagement.findById(leadId);
      if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });
  
      // Add engineer to tried list
      if (!lead.triedEngineers) lead.triedEngineers = [];
      if (!lead.triedEngineers.includes(engineerId)) {
        lead.triedEngineers.push(engineerId);
      }
  
      // Remove current engineer
      lead.assignedEngineerId = null;
  
      // Find next engineer
      const ServiceEngineer = require("../../models/serviceEngineerModel");
  
      const nextEngineer = await ServiceEngineer.findOne({
        assignedArea: lead.customerAddress,
        status: "active",
        _id: { $nin: lead.triedEngineers }
      });
  
      if (nextEngineer) {
        lead.assignedEngineerId = nextEngineer._id;
        lead.status = "pending";
        message = "Next engineer assigned";
      } else {
        lead.status = "no_engineer_available";
        message = "No engineer available in this area";
      }
  
      await lead.save({ validateBeforeSave: false });
  
      res.json({
        success: true,
        message,
        data: lead
      });
  
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  };