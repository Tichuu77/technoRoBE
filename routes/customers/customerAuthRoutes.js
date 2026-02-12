const express = require("express");
const { verifyLoginOtp,
    loginByOtp,
    resendOtp, 
    registerVerifyOtp,
    registerByOtp,
    registerUserDetails} = require("../../controllers/customers/customerAuthController");
const router = express.Router();

router.post("/send-otp/login", loginByOtp);
router.post("/verify/login-otp", verifyLoginOtp);
router.post("/resend-otp", resendOtp);

router.post("/register/send-otp", registerByOtp);
router.post("/register/verify-otp", registerVerifyOtp);
router.post("/register/user-details", registerUserDetails);

module.exports = router;        