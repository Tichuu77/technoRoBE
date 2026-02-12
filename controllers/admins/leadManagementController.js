// controllers/leadManagementController.js
const LeadManagement = require("../../models/LeadManagementModel");
const ServiceEngineer = require("../../models/serviceEngineerModel")
const Joi = require("joi");
const NotificationService = require("../../utils/notificationService");
const vendorModel = require("../../models/vendorModel");
const uploadToCloudinary = require("../../utils/cloudinary");

exports.createLead = async (req, res) => {
  try {
    const lead = await LeadManagement.create(req.body);
    // await NotificationService.notifyLeadAssignment(lead, engineer, vendor);

    res.status(201).json({ success: true, data: lead });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateLead = async (req, res) => {
  try {
    const lead = await LeadManagement.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });
    res.json({ success: true, data: lead });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAllLeads = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = "",
      status,
      vendorId,
      engineerId,
      startDate,
      endDate,
    } = req.query;

    const filter = {};

    // ✅ Status filter
    if (status) filter.status = status;

    // ✅ Vendor filter
    if (vendorId) filter.assignedVendorId = vendorId;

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


exports.deleteLead = async (req, res) => {
  try {
    const lead = await LeadManagement.findByIdAndDelete(req.params.id);
    if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });
    res.json({ success: true, message: "Lead deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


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

exports.assignLead = async (req, res) => {
  try {
    const { id } = req.params;
    const { assignedVendorId, assignedEngineerId, serviceDate, serviceTime } = req.body;

    // Find lead
    const lead = await LeadManagement.findById(id);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    // Check if lead can be assigned
    if (lead.status === "completed" || lead.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: `Cannot assign lead with status: ${lead.status}`,
      });
    }

    let engineer = null;
    let vendor = null;

    // Verify and fetch engineer if provided
    if (assignedEngineerId) {
      engineer = await ServiceEngineer.findById(assignedEngineerId);
      if (!engineer) {
        return res.status(404).json({
          success: false,
          message: "Engineer not found",
        });
      }
      lead.assignedEngineerId = assignedEngineerId;
    }

    // Verify and fetch vendor if provided
    if (assignedVendorId) {
      vendor = await vendorModel.findById(assignedVendorId);
      if (!vendor) {
        return res.status(404).json({
          success: false,
          message: "Vendor not found",
        });
      }
      lead.assignedVendorId = assignedVendorId;
    }

    // Update lead details
    if (serviceDate) {
      const parsedDate = parseServiceDate(serviceDate);
      if (isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid service date provided",
        });
      }
      lead.serviceDate = parsedDate;
    }

    if (serviceTime) {
      lead.serviceTime = formatServiceTime(serviceTime);
    }

    lead.status = "progress";
    await lead.save();

    // Populate lead data
    const populatedLead = await LeadManagement.findById(id)
      .populate("service", "name description price")
      .populate("customer", "name phone email address")
      .populate("assignedEngineerId", "name phone email skills")
      .populate("assignedVendorId", "name phone email companyName");

    // Send notifications
    await NotificationService.notifyLeadAssignment(populatedLead, engineer, vendor);

    res.json({
      success: true,
      message: "Lead assigned successfully",
      data: populatedLead,
    });
  } catch (error) {
    console.error("Error assigning lead:", error);
    res.status(500).json({
      success: false,
      message: "Error assigning lead",
      error: error.message,
    });
  }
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
    await lead.save({validateBeforeSave:false});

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
 

    await lead.save({validateBeforeSave:false});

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