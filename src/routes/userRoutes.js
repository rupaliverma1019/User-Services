const express = require("express");

const {
  registerWithEmail,
  sendPhoneOTP,
  verifyPhoneOTP,
  registerWithPhone,
  loginUser,
} = require("../controllers/userController");


const router = express.Router();

router.post( "/register/email", registerWithEmail);
router.post(  "/register/phone/send-otp", sendPhoneOTP);
router.post(  "/register/phone/verify-otp",  verifyPhoneOTP);
router.post(  "/register/phone",  registerWithPhone);
router.post( "/login", loginUser);
module.exports = router