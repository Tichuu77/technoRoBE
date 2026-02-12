
const LeadManagement = require("../../models/LeadManagementModel")
const Customer = require("../../models/customerModel")
const Product = require("../../models/productModel")
const Order = require("../../models/orderModel")
const Service = require("../../models/serviceModel")



const mongoose = require("mongoose")

const Razorpay = require('razorpay');
const { verifyPaymentSignature, paymentFailed } = require("../../utils/helper")


const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
})



exports.addToCart = async (req, res) => {
  try {
    const customerId = req.user.id;  // logged in customer
    const { itemId, itemType, quantity = 1 } = req.body;

    if (!itemId || !itemType) {
      return res.status(400).json({ success: false, message: "itemId & itemType are required" });
    }

    if (!["Product", "Service"].includes(itemType)) {
      return res.status(400).json({ success: false, message: "Invalid item type" });
    }

    // Check if item exists
    const model = itemType === "Product" ? Product : Service;
    const itemExists = await model.findById(itemId);

    if (!itemExists) {
      return res.status(404).json({ success: false, message: `${itemType} not found` });
    }

    let customer = await Customer.findById(customerId);

    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    // Check if item already exists in cart
    const existing = customer.carts.find(
      (i) => i.itemId.toString() === itemId && i.itemModel === itemType
    );


    if (existing) {
      existing.quantity += quantity;
    } else {
      customer.carts.push({
        itemId,
        itemModel: itemType,
        quantity,
        price: itemExists.price

      });
    }

    await customer.save();

    return res.status(200).json({
      success: true,
      message: "Item added to cart",
      cart: customer.cart
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
exports.increaseQuantity = async (req, res) => {
  try {
    const { cartItemId } = req.body;

    const customer = await Customer.findById(req.user.id);
    const item = customer.carts.id(cartItemId);

    if (!item) {
      return res.status(404).json({ success: false, message: "Cart item not found" });
    }

    // Optional: stock check (only for Product)
    if (item.itemModel === "Product") {
      const product = await Product.findById(item.itemId);
      if (!product || item.quantity >= product.stock) {
        return res.status(400).json({
          success: false,
          message: "Product stock limit reached"
        });
      }
    }

    item.quantity += 1;
    await customer.save();

    res.json({ success: true, message: "Quantity increased", cart: customer.carts });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

exports.decreaseQuantity = async (req, res) => {
  try {
    const { cartItemId } = req.body;

    const customer = await Customer.findById(req.user.id);
    const item = customer.carts.id(cartItemId);

    if (!item) {
      return res.status(404).json({ success: false, message: "Cart item not found" });
    }

    if (item.quantity > 1) {
      item.quantity -= 1;
    } else {
      item.remove(); // 🔥 Mongoose safe remove
    }

    await customer.save();

    res.json({ success: true, message: "Quantity updated", cart: customer.carts });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};




exports.removeFromCart = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { cartItemId } = req.body;

    const customer = await Customer.findById(customerId);

    customer.carts = customer.carts.filter(
      (i) => i._id.toString() !== cartItemId
    );

    await customer.save();

    res.json({
      success: true,
      message: "Item removed successfully",
      cart: customer.carts
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};


exports.getCart = async (req, res) => {
  try {
    const customerId = req.user.id;

    const customer = await Customer.findById(customerId)
      .populate("carts.itemId");

    res.json({
      success: true,
      cart: customer.carts
    });

  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};



// for preoduct
exports.createOrder = async (req, res) => {
  try {
    const {

      items,

      shippingAddress,
      payment,
      notes,
      plateformFess,
      taxesAndFees,
      shippingCost,
    } = req.body;

    const customer = req.user.id

    // ✅ 1. Validate customer exists
    const customerExists = await Customer.findById(customer);
    if (!customerExists) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // ✅ 2. Validate and process items
    const processedItems = [];
    if (items && items.length > 0) {
      for (const item of items) {
        const product = await Product.findById(item.productId);

        if (!product) {
          return res.status(404).json({
            success: false,
            message: `Product with ID ${item.productId} not found`,
          });
        }

        // Check stock availability
        if (product.stock < item.quantity) {
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for product: ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}`,
          });
        }

        // Calculate item subtotal
        const itemSubtotal =
          item.quantity * product.price - (item.discount || 0);

        processedItems.push({
          productId: product._id,
          name: product.name,
          quantity: item.quantity,
          price: product.price,
          discount: product.discount || 0,
          subtotal: itemSubtotal,
        });

        // Update product stock
        // product.stock -= item.quantity;
        await product.save();
      }
    }

    // ✅ 3. Validate and process services
    // const processedServices = [];
    // if (services && services.length > 0) {
    //   for (const service of services) {
    //     const serviceDoc = await Service.findById(service.serviceId);

    //     if (!serviceDoc) {
    //       return res.status(404).json({
    //         success: false,
    //         message: `Service with ID ${service.serviceId} not found`,
    //       });
    //     }

    //     // Calculate service subtotal
    //     const serviceSubtotal =
    //       service.quantity * serviceDoc.price - (service.discount || 0);

    //     processedServices.push({
    //       serviceId: serviceDoc._id,
    //       name: serviceDoc.name,
    //       quantity: service.quantity,
    //       price: serviceDoc.price,
    //       discount: service.discount || 0,
    //       subtotal: serviceSubtotal,
    //     });
    //   }
    // }

    // ✅ 4. Validate shipping address
    if (!shippingAddress || !shippingAddress.fullName || !shippingAddress.phone) {
      return res.status(400).json({
        success: false,
        message: "Complete shipping address is required",
      });
    }

    // ✅ 5. Validate payment method
    if (!payment || !payment.method) {
      return res.status(400).json({
        success: false,
        message: "Payment method is required",
      });
    }




    // ✅ 6. Create order
    const newOrder = new Order({
      customer,
      items: processedItems,
      // services: processedServices,
      shippingAddress,
      payment: {
        method: payment.method,
        status: payment.status || "pending",

      },

      plateformFess: plateformFess || 0,
      taxesAndFees: taxesAndFees || 0,
      shippingCost: shippingCost || 0,
      notes: notes || "",
      orderStatus: "pending",
    });

    newOrder.statusHistory.push({
      status: "pending",
      updatedBy: "Customer",
      updatedById: req.user.id,
      note: `new order created by ${req.user.doc.name}`
    })

    // Save order (pre-save middleware will calculate totals)
    await newOrder.save();

    // ✅ 7. Populate order details for response
    const populatedOrder = await Order.findById(newOrder._id)
      .populate("customer", "name email phone address age")
      .populate("items.productId", "name category")
      .populate("services.serviceId", "name category");

    // ✅ 8. Send success response
    return res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: {
        order: populatedOrder,
        orderId: populatedOrder.orderId,
        totalAmount: populatedOrder.totalAmount,
        orderStatus: populatedOrder.orderStatus,
      },
    });

  } catch (error) {
    console.error("Error creating order:", error);

    // Handle duplicate orderId error
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Order ID already exists. Please try again.",
      });
    }

    // Handle validation errors
    if (error.name === "ValidationError") {
      const errors = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create order",
      error: error.message,
    });
  }
}




// razorpay order
// razorpay related controllers will be here
exports.createRazorPayOrder = async (req, res) => {
  try {
    const { orderId, orderType } = req.body;
    let order;
    if (orderType == 'product') {

      order = await Order.findOne({
        $or: [{ _id: orderId }, { orderId: orderId }]
      });

    } else {
      order = await LeadManagement.findOne({
        $or: [{ _id: orderId }, { orderId: orderId }]
      });
    }



    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.payment.status === 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'Order is already paid'
      });
    }

    // Create Razorpay order
    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(order.totalAmount * 100),
      currency: 'INR',
      receipt: order.orderId,
      notes: {
        orderId: order.orderId,
        order_Id: order._id.toString(),
        userId: order.customer.toString()
      }
    });

    // Store Razorpay order details
    order.payment.transactionId = razorpayOrder.id;
    order.payment.paymentGateway = 'Razorpay';
    order.payment.razorpay = order.payment.razorpay || {};
    order.payment.razorpay.orderId = razorpayOrder.id;
    order.payment.razorpay.orderCreatedAt = new Date(razorpayOrder.created_at * 1000);
    order.payment.razorpay.attemptCount = (order.payment.razorpay.attemptCount || 0) + 1;

    await order.save();

    res.status(200).json({
      success: true,
      data: {
        order_Id: order._id,
        orderId: order.orderId,
        razorpayOrderId: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        keyId: process.env.RAZORPAY_KEY_ID
      }
    });

  } catch (error) {
    console.error('Razorpay order creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create payment order',
      error: error.message
    });
  }
}


exports.verifyRazorPayPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderType
    } = req.body;

    // Verify signature
    const isValid = verifyPaymentSignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment signature'
      });
    }



    let order;

    // Find order
    if (orderType == 'product') {
      order = await Order.findOne({
        'payment.razorpay.orderId': razorpay_order_id
      });

    } else {
      order = await LeadManagement.findOne({
        'payment.razorpay.orderId': razorpay_order_id
      });
    }



    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Fetch payment details from Razorpay
    const payment = await razorpay.payments.fetch(razorpay_payment_id);

    // Update payment information with all Razorpay details
    order.payment.status = 'Completed';
    order.payment.transactionId = razorpay_payment_id;
    order.payment.paidAt = new Date();
    order.payment.method = mapPaymentMethod(payment.method);
    order.payment.paymentGateway = 'Razorpay';

    // Store comprehensive Razorpay data
    order.payment.razorpay.paymentId = razorpay_payment_id;
    order.payment.razorpay.signature = razorpay_signature;
    order.payment.razorpay.paymentCapturedAt = new Date(payment.created_at * 1000);
    order.payment.razorpay.paymentMethod = payment.method;
    order.payment.razorpay.paymentEmail = payment.email;
    order.payment.razorpay.paymentContact = payment.contact;

    // Store method-specific details
    switch (payment.method) {
      case 'upi':
        order.payment.razorpay.vpa = payment.vpa;
        break;

      case 'card':
        if (payment.card) {
          order.payment.razorpay.cardNetwork = payment.card.network;
          order.payment.razorpay.cardLast4 = payment.card.last4;
          order.payment.razorpay.cardType = payment.card.type;
        }
        break;

      case 'wallet':
        order.payment.razorpay.walletName = payment.wallet;
        break;

      case 'netbanking':
        order.payment.razorpay.bankName = payment.bank;
        break;
    }


   const customer = await Customer.findById(req.user.id);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }


    // Update order status
    if (order.orderStatus === 'pending' || "new") {
      order.orderStatus = 'confirmed';
      if (orderType !== 'product') {
        customer.AMCServices.push(order.service);
        await customer.save();
      }
      order.statusHistory.push({
        status: 'Confirmed',
        note: 'Payment completed successfully',
        timestamp: new Date(),
        updatedById: req.user.id,
        updatedBy: 'Customer'
      });
    }

    await order.save();

    res.status(200).json({
      success: true,
      message: 'Payment verified successfully',
      data: {
        orderId: order._id,
        orderId: order.orderId,
        paymentStatus: order.payment.status,
        orderStatus: order.orderStatus,
        paymentMethod: order.payment.method
      }
    });

  } catch (error) {
    console.error('Payment verification error:', error);
    paymentFailed({
      razorpay_order_id,
      error_code: error.error.code,
      error_description: error.error.description,
      error_source: error.error.source,
      error_step: error.error.step,
      error_reason: error.error.reason
    });
    res.status(500).json({
      success: false,
      message: 'Payment verification failed',
      error: error.message
    });
  }
}






exports.getOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId)
      .populate("customer", "name email phone")
      .populate("items.productId", "name category images")
      .populate("services.serviceId", "name category");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    console.error("Error fetching order:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch order",
      error: error.message,
    });
  }
}

exports.getOrders = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,

      startDate,
      endDate,
    } = req.query;

    const query = {};
    // const customerId = 
    // Apply filters

    console.log(req.user.id, "id")
    if (status) query.orderStatus = status;

    query.customer = req.user.id;


    if (startDate || endDate) {
      query.orderedDate = {};
      if (startDate) query.orderedDate.$gte = new Date(startDate);
      if (endDate) query.orderedDate.$lte = new Date(endDate);
    }

    const orders = await Order.find(query)
      .populate("customer", "name email phone")
      .sort({ orderedDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const count = await Order.countDocuments(query);

    return res.status(200).json({
      success: true,
      data: orders,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      totalOrders: count,
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
      error: error.message,
    });
  }
}


exports.cancelOrder = async (req, res) => {
  try {
    const status = "cancelled";

    const validStatuses = [
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "refunded",
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    // 🔥 Fetch order first (not updating directly)
    const order = await Order.findById(req.params.orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // 🔒 Ensure only the owner can cancel
    if (order.customer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to cancel this order",
      });
    }

    // 🔄 Update status
    order.orderStatus = status;

    // Ensure statusHistory exists
    if (!order.statusHistory) order.statusHistory = [];

    order.statusHistory.push({
      status: "cancelled",
      updatedBy: "Customer",
      updatedById: req.user.id,
      note: `Order cancelled by customer`,
      updatedAt: new Date(),
    });

    await order.save();

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      data: order,
    });
  } catch (error) {
    console.error("Error cancelling order:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to cancel order",
      error: error.message,
    });
  }
};

exports.deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Only allow cancellation of pending or confirmed orders
    if (!["pending", "confirmed"].includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel order with status: ${order.orderStatus}`,
      });
    }

    // Restore product stock
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: item.quantity },
      });
    }

    order.orderStatus = "cancelled";
    await order.save();

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      data: order,
    });
  } catch (error) {
    console.error("Error cancelling order:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to cancel order",
      error: error.message,
    });
  }
}




exports.createService = async (req, res) => {
  try {
    const {
      serviceId,
      customerContact,
      customerAddress,
      serviceDate,
      serviceTime,
      priority,
      remarks,

      subtotal,
      totalAmount,
      plateformFess,
      taxesAndFees,

      payment
    } = req.body;

    // 🔍 Validate service
    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    // 🔍 Validate customer (from token)
    const customer = await Customer.findById(req.user.id);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // 🧮 Safety: Convert numbers
    const toNum = (v) => (isNaN(Number(v)) ? 0 : Number(v));

    // 🆕 Create Lead
    const lead = new LeadManagement({
      service: serviceId,
      customer: req.user.id,
      customerContact,
      customerAddress,
      serviceDate,
      serviceTime,
      priority: priority || "medium",
      remarks: remarks || "",

      orderId: `ORD-${Date.now()}`,

      // 🔥 Billing Section
      subtotal: toNum(subtotal),
      totalAmount: toNum(totalAmount),
      plateformFess: toNum(plateformFess),
      taxesAndFees: toNum(taxesAndFees),

      // 🔥 Payment Section
      payment: {
        method: payment?.method || "COD",
        status: payment?.status || "Pending",

      },

      // 🔥 Status History
      statusHistory: [
        {
          status: "new",
          updatedBy: "Customer",
          updatedById: req.user.id,
          note: "Lead created by customer"
        }
      ]
    });

    await lead.save();

    return res.status(201).json({
      success: true,
      message: "Lead created successfully",
      data: lead,
    });
  } catch (error) {
    console.error("Error creating lead:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create lead",
      error: error.message,
    });
  }
};

exports.cancelServiceByCustomer = async (req, res) => {
  try {
    const leadId = req.params.id;

    // Fetch the lead
    const lead = await LeadManagement.findById(leadId);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Service lead not found",
      });
    }

    // Check if this customer owns the lead
    if (lead.customer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to cancel this service",
      });
    }

    // Block cancellation if already completed or rejected
    if (["completed", "rejected", "cancelled"].includes(lead.status)) {
      return res.status(400).json({
        success: false,
        message: `Service is already ${lead.status}, cannot cancel`,
      });
    }

    // Update status
    lead.status = "cancelled";

    // Push status history
    lead.statusHistory.push({
      status: "cancelled",
      updatedBy: "Customer",
      updatedById: req.user.id,
      note: "Service cancelled by customer",
      timestamp: new Date(),
    });

    await lead.save();

    return res.status(200).json({
      success: true,
      message: "Service cancelled successfully",
      data: lead,
    });
  } catch (error) {
    console.error("Error cancelling service:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to cancel service",
      error: error.message,
    });
  }
};


exports.getCustomerServicesHistory = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      startDate,
      endDate
    } = req.query;

    const pageNum = Number(page);
    const limitNum = Number(limit);

    // ----- Build Query -----
    const query = {
      customer: req.user.id, // Only logged-in customer's services
    };

    if (status) {
      query.status = status;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // ----- Fetch Services -----
    const services = await LeadManagement.find(query)
      .populate("service", "name category price images") // include service details
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    const total = await LeadManagement.countDocuments(query);

    return res.status(200).json({
      success: true,
      data: services,
      pagination: {
        total,
        totalPages: Math.ceil(total / limitNum),
        currentPage: pageNum,
        limit: limitNum
      }
    });

  } catch (error) {
    console.error("Error fetching customer service history:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch service history",
      error: error.message,
    });
  }
};


exports.createAmcPlan = async (req, res) => {
  try {
    const {
      serviceId,
      customerContact,
      customerAddress,
      // serviceDate,
      // serviceTime,
      priority,
      remarks,

      subtotal,
      totalAmount,
      plateformFess,
      taxesAndFees,

      payment
    } = req.body;

    // -------------------------------
    // 1️⃣ Validate Service Exists
    // -------------------------------
    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: "AMC service not found",
      });
    }

    // Check if service category is AMC
    if (service.category !== "AMC") {
      return res.status(400).json({
        success: false,
        message: "Selected service is not an AMC plan",
      });
    }

    // -------------------------------
    // 2️⃣ Validate Customer
    // -------------------------------
    const customer = await Customer.findById(req.user.id);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // -------------------------------
    // 3️⃣ Online Payment Only
    // -------------------------------
    const allowedPaymentMethods = ['COD', 'Online', 'UPI', 'Card', 'Wallet'];

    if (!payment || !allowedPaymentMethods.includes(payment.method)) {
      return res.status(400).json({
        success: false,
        message: "Only online payment is allowed for AMC",
        allowedMethods: allowedPaymentMethods,
      });
    }

    // -------------------------------
    // 4️⃣ Number Safety
    // -------------------------------
    const toNum = (v) => (isNaN(Number(v)) ? 0 : Number(v));

    // -------------------------------
    // 5️⃣ Create AMC Plan (Lead)
    // -------------------------------
    const amc = new LeadManagement({
      service: serviceId,
      customer: req.user.id,
      customerContact,
      customerAddress,
      // serviceDate,
      // serviceTime,
      priority: priority || "medium",
      remarks: remarks || "",

      orderId: `ORD-${Date.now()}`,

      subtotal: toNum(subtotal),
      totalAmount: toNum(totalAmount),
      plateformFess: toNum(plateformFess),
      taxesAndFees: toNum(taxesAndFees),

      payment: {
        method: payment.method || "Online",           // Only online options
        status: payment.status || "Pending",

      },

      status: "pending",

      statusHistory: [
        {
          status: "new",
          updatedBy: "Customer",
          updatedById: req.user.id,
          note: "AMC plan created by customer",
          timestamp: new Date(),
        }
      ]
    });

    await amc.save();

    // customer.AMCServices.push(serviceId);
    // await customer.save();


    return res.status(201).json({
      success: true,
      message: "AMC Plan Created Successfully",
      data: amc,
    });

  } catch (error) {
    console.error("Error creating AMC plan:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create AMC plan",
      error: error.message,
    });
  }
};

exports.getLeadById = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ID format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Lead ID format"
      });
    }

    // Fetch Lead with all relations
    const lead = await LeadManagement.findById(id)
      .populate("customer", "name email phone")
      .populate("service", "name description price")
      .populate("assignedVendorId", "name email phone")
      .populate("assignedEngineerId", "name email phone")
      .lean();

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: lead
    });

  } catch (error) {
    console.error("Error fetching lead by ID:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching lead",
      error: error.message
    });
  }
};
