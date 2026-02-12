const Customer = require("../../models/customerModel");

/**
 * ➕ ADD NEW ADDRESS
 */
exports.addAddress = async (req, res) => {
  try {
    const customerId = req.user.id;
    const address = req.body;

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    // If new address is default → unset others
    if (address.isDefault) {
      customer.addresses.forEach(addr => addr.isDefault = false);
    }

    customer.addresses.push(address);
    await customer.save();

    res.status(201).json({
      success: true,
      message: "Address added successfully",
      addresses: customer.addresses
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * ✏️ UPDATE ADDRESS
 */
exports.updateAddress = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { addressId } = req.params;

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    const address = customer.addresses.id(addressId);
    if (!address) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }

    // If setting default → unset others
    if (req.body.isDefault) {
      customer.addresses.forEach(addr => addr.isDefault = false);
    }

    Object.assign(address, req.body);
    await customer.save();

    res.json({
      success: true,
      message: "Address updated successfully",
      address
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * 🗑 DELETE ADDRESS
 */
exports.deleteAddress = async (req, res) => {
    try {
      const customerId = req.user.id;
      const { addressId } = req.params;
  
      const customer = await Customer.findById(customerId);
      if (!customer) {
        return res.status(404).json({
          success: false,
          message: "Customer not found",
        });
      }
  
      const addressIndex = customer.addresses.findIndex(
        (addr) => addr._id.toString() === addressId
      );
  
      if (addressIndex === -1) {
        return res.status(404).json({
          success: false,
          message: "Address not found",
        });
      }
  
      customer.addresses.splice(addressIndex, 1); // ✅ correct way
      await customer.save();
  
      res.json({
        success: true,
        message: "Address deleted successfully",
      });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  };
  

/**
 * 📃 GET ALL ADDRESSES
 */
exports.getAddresses = async (req, res) => {
  try {
    const customer = await Customer.findById(req.user.id).select("addresses");
    res.json({ success: true, addresses: customer.addresses });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
