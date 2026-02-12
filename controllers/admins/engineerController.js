
const ServiceEngineer = require("../../models/serviceEngineerModel");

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
      addedBy: req.user.id,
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
    const searchFilter = search
      ? {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { phone: { $regex: search, $options: "i" } },
          ],
        }
      : {};

    // 🔍 Count total matching documents
    const totalCount = await ServiceEngineer.countDocuments(searchFilter);

    // 📄 Fetch paginated data
    const engineers = await ServiceEngineer.find(searchFilter)
      .sort({ createdAt: -1 }) // optional: newest first
      .skip((page - 1) * limit)
      .limit(Number(limit));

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

exports.toggleEngineerVerification = async (req, res) => {
  try {
    const engineer = await ServiceEngineer.findById(req.params.id);
    const Status = req.params.status;
    if (!engineer) return res.status(404).json({ success: false, message: "engineer not found" });
    if (Status !== "verified" && Status !== "rejected")     {
      return res.status(400).json({ success: false, message: "Invalid status value" });
    }
    engineer.isAccountVerified = Status === "verified"? true : false;
    engineer.verificationStatus = Status;
    await engineer.save();
    res.json({ success: true, message: "Verification status updated", isAccountVerified: engineer.isAccountVerified });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}