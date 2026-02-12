const crypto = require('crypto');
const Order = require('../models/orderModel');

function verifyPaymentSignature(orderId, paymentId, signature) {
  const text = orderId + '|' + paymentId;
  const generated = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(text)
    .digest('hex');
  console.log(generated, "generated");
  console.log(signature, "signature");
  return generated === signature;
}

function verifyWebhookSignature(body, signature) {
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(JSON.stringify(body))
    .digest('hex');
  
  return expected === signature;
}


const paymentFailed = async ({
  razorpay_order_id,
  error_code,
  error_description,
  error_source,
  error_step,
  error_reason
}) => {
  try {
    const order = await Order.findOne({
      'payment.razorpay.orderId': razorpay_order_id
    });

    if (!order) {
      return {
        success: false,
        message: 'Order not found'
      };
    }

    order.payment.status = 'Failed';

    // Save Razorpay error details
    order.payment.razorpay.errorCode = error_code || null;
    order.payment.razorpay.errorDescription = error_description || null;
    order.payment.razorpay.errorSource = error_source || null;
    order.payment.razorpay.errorStep = error_step || null;
    order.payment.razorpay.errorReason = error_reason || null;

    order.statusHistory.push({
      status: order.status,
      note: `Payment failed: ${error_description || 'Unknown error'}`,
      timestamp: new Date()
    });

    await order.save();

    return {
      success: true,
      message: 'Payment failure recorded'
    };

  } catch (error) {
    console.error('Payment failure handling error:', error);

    throw new Error('Failed to record payment failure');
  }
};


module.exports = {
    paymentFailed,
   
    verifyPaymentSignature,
    verifyWebhookSignature
  };