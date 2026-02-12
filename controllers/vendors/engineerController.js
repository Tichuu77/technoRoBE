
const ServiceEngineer = require("../../models/serviceEngineerModel");
const LeadManagement = require("../../models/LeadManagementModel");
const bcrypt = require("bcryptjs")

const {
  createEngineerValidation,
  updateEngineerValidation,
} = require("../../validations/serviceEngineerValidation");



exports.createEngineer = async (req, res) => {
  try {
    const { error } = createEngineerValidation.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const { name, phone, password, assignedArea } = req.body;

    const existing = await ServiceEngineer.findOne({ phone });
    if (existing)
      return res.status(400).json({ message: " phone already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const newEngineer = await ServiceEngineer.create({
      name,
      vendorId: req.user.id,
      phone,
      password: hashedPassword,
      assignedArea,
      skills: req.body.skills || [],
    });

    res.status(201).json({ message: "Engineer created successfully", data: newEngineer });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getAllEngineers = async (req, res) => {
  try {
    // 🧭 Query parameters
    const { page = 1, limit = 10, search = "" } = req.query;

    // 🧠 Build search filter
    const searchFilter = {};

    // 🔍 Add search filter
    if (search) {
      searchFilter.$or = [
        { name: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ];
    }

    // 🔗 Add vendor filter if provided
    searchFilter.vendorId = req.user.id;

    // 🔍 Count total matching documents
    const totalCount = await ServiceEngineer.countDocuments(searchFilter);

    // 📄 Fetch paginated data
    const engineers = await ServiceEngineer.find(searchFilter)
      .sort({ createdAt: -1 }) // newest first
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate("vendorId", "name email phone"); // optional populate

    // 📦 Send response
    res.json({
      success: true,
      data: engineers,
      pagination: {
        total: totalCount,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (err) {
    console.error("Error fetching engineers:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};


exports.getEngineerById = async (req, res) => {
  try {
    const engineer = await ServiceEngineer.findById(req.params.id).select("-password");
    if (!engineer) return res.status(404).json({ message: "Engineer not found" });
    res.json({ data: engineer });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateEngineer = async (req, res) => {
  try {
    // 🧾 Validate request body
    const { error } = updateEngineerValidation.validate(req.body);
    if (error)
      return res.status(400).json({ success: false, message: error.message });

    const updateData = { ...req.body };

    // 🔒 Hash password if present
    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    }

    const engineer = await ServiceEngineer.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select("-password");

    if (!engineer)
      return res
        .status(404)
        .json({ success: false, message: "Engineer not found" });

    res.json({
      success: true,
      message: "Engineer updated successfully",
      data: engineer,
    });
  } catch (err) {
    console.error("Engineer update error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteEngineer = async (req, res) => {
  try {
    const deleted = await ServiceEngineer.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Engineer not found" });
    res.json({ message: "Engineer deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
exports.toggleStatus = async (req, res) => {
  try {
    const engineer = await ServiceEngineer.findById(req.params.id);
    if (!engineer) return res.status(404).json({ success: false, message: "engineer not found" });

    engineer.status = engineer.status === "active" ? "inactive" : "active";
    await engineer.save();
    res.json({ success: true, message: "Status updated", status: engineer.status });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};



exports.getEngineerLeadStats = async (req, res) => {
  try {
    const { engineerId } = req.params;

    if (!engineerId) {
      return res.status(400).json({
        success: false,
        message: "Engineer ID is required",
      });
    }

    // 1️⃣ Total Leads Assigned
    const totalAssigned = await LeadManagement.countDocuments({
      assignedEngineerId: engineerId,
    });

    // 2️⃣ Ongoing Leads (status = "progress")
    const ongoingLeads = await LeadManagement.countDocuments({
      assignedEngineerId: engineerId,
      status: "progress",
    });

    // 3️⃣ Rejected Leads (engineer rejected)
    const rejectedLeads = await LeadManagement.countDocuments({
      assignedEngineerId: engineerId,
      "acceptance.engineer.isAccepted": false,
    });

    // 4️⃣ Completed Leads (for success rate)
    const completedLeads = await LeadManagement.countDocuments({
      assignedEngineerId: engineerId,
      status: "completed",
    });

    // ✅ Success Rate Calculation
    const successRate =
      totalAssigned > 0 ? ((completedLeads / totalAssigned) * 100).toFixed(2) : 0;

    // 5️⃣ Combine stats
    res.status(200).json({
      success: true,
      data: {
        engineerId,
        totalAssigned,
        ongoingLeads,
        rejectedLeads,
        completedLeads,
        successRate: `${successRate}%`,
      },
    });
  } catch (err) {
    console.error("Error fetching engineer stats:", err);
    res.status(500).json({
      success: false,
      message: "Server error while fetching engineer stats",
      error: err.message,
    });
  }
};

exports.getAllLeadsOfEngineer = async (req, res) => {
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
        const engineerId = req.params.engineerId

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
