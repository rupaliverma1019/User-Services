const bcrypt = require("bcryptjs")
const { pool } = require("../config/db")
const { generateOTP, getOTPExpiry } = require("../utils/otp")

const registerWithEmail = async(req , res) =>{
    try {
        const {name , email , password} = req.body
        if(!name || !email || !password )
        {
            return res.status(400).json({
                success : false,
                message : "Name, email and password are required"
            })
        }

        const [existingUsers] = await pool.execute(
            "SELECT id FROM users WHERE email = ? ",
            [email]
        )

     if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password , 10)

     const [result] = await pool.execute(
        `INSERT INTO users
      (name, email, password, is_email_verified)
      VALUES (?, ?, ?, ?)`,
      [
        name,
        email,
        hashedPassword,
        true,
      ]
    )
    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      user: {
        id: result.insertId,
        name,
        email,
      },
    });


    } catch (error) {
        console.error("Email Registration Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  
    }
}

const sendPhoneOTP = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({
        success: false,
        message: "Phone number is required",
      });
    }

    const [existingUsers] = await pool.execute(
      "SELECT id FROM users WHERE phone = ?",
      [phone]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Phone number already registered",
      });
    }
console.log("Phone received:", phone);
    const otp = generateOTP();
    console.log("Generated OTP:", otp);
    const expiresAt = getOTPExpiry();

    await pool.execute(
      `INSERT INTO otp_verifications
      (phone, otp, expires_at)
      VALUES (?, ?, ?)`,
      [
        phone,
        otp,
        expiresAt,
      ]
    );

    // Temporary development solution
    console.log(`OTP for ${phone}: ${otp}`);

    return res.status(200).json({
      success: true,
      message: "OTP sent successfully",
      expiresIn: 300,
       otp: otp
    });
  } catch (error) {
    console.error("Send OTP Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to send OTP",
      error: error.message
    });
  }
};

const verifyPhoneOTP = async( req , res) =>{
   try {
    const {phone , otp } = req.body
    if (!phone || !otp) {
      return res.status(400).json({
        success: false,
        message: "Phone and OTP are required",
      });
    }
    const [records] = await pool.execute(
      `SELECT *
       FROM otp_verifications
       WHERE phone = ?
       AND otp = ?
       AND verified = false
       ORDER BY id DESC
       LIMIT 1`,
      [phone, otp]
    );
    if (records.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
      });
    }
    const otpRecord = records[0];
     const currentTime = new Date();

     if (currentTime > new Date(otpRecord.expires_at)) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired",
      });
    }
     await pool.execute(
      `UPDATE otp_verifications
       SET verified = true
       WHERE id = ?`,
      [otpRecord.id]
    );
    return res.status(200).json({
      success: true,
      message: "Phone verified successfully",
      phoneVerified: true,
    });
    
   } catch (error) {
    console.error("Verify OTP Error:", error);

    return res.status(500).json({
      success: false,
      message: "OTP verification failed",
    });
   }

}

const registerWithPhone = async (req, res) => {
  try {
    const {
      name,
      phone,
      password,
    } = req.body;

    if (!name || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, phone and password are required",
      });
    }

    const [verifiedOTP] = await pool.execute(
      `SELECT id
       FROM otp_verifications
       WHERE phone = ?
       AND verified = true
       ORDER BY id DESC
       LIMIT 1`,
      [phone]
    );

    if (verifiedOTP.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Phone number is not verified",
      });
    }

    const [existingUsers] = await pool.execute(
      "SELECT id FROM users WHERE phone = ?",
      [phone]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Phone number already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.execute(
      `INSERT INTO users
      (
        name,
        phone,
        password,
        is_phone_verified
      )
      VALUES (?, ?, ?, ?)`,
      [
        name,
        phone,
        hashedPassword,
        true,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      user: {
        id: result.insertId,
        name,
        phone,
      },
    });
  } catch (error) {
    console.error("Phone Registration Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create account",
    });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, phone, password } = req.body;

    let query;
    let value;

    if (email) {
      query = "SELECT * FROM users WHERE email = ?";
      value = email;
    } else {
      query =
        "SELECT * FROM users WHERE phone = ?";
      value = phone;
    }

    const [users] = await pool.execute(
      query,
      [value]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const user = users[0];

    const isPasswordMatched =
      await bcrypt.compare(
        password,
        user.password
      );

    if (!isPasswordMatched) {
      return res.status(401).json({
        success: false,
        message: "Invalid password",
      });
    }

    return res.status(200).json({
      success: true,

      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.mobileNo,
      },
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};




module.exports = {
  registerWithEmail,
  sendPhoneOTP,
  verifyPhoneOTP,
  registerWithPhone,
  loginUser
};