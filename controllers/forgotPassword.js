const Admin = require('../models/adminSchema');
const Teacher = require('../models/teacherSchema');
const Student = require('../models/studentSchema');
const ResetToken = require('../models/resetTokenSchema');
const crypto = require('crypto');

const forgotPassword = async (req, res) => {
  try {
    const { email, role } = req.body;

    let user = null;

    if (role === "admin") user = await Admin.findOne({ email });
    if (role === "teacher") user = await Teacher.findOne({ email });
    if (role === "student") user = await Student.findOne({ email });

    if (!user) return res.status(404).json({ message: "User not found" });

    const token = crypto.randomBytes(32).toString("hex");

    await ResetToken.create({
      userId: user._id,
      role,
      token
    });

    const resetLink = `http://localhost:3000/reset-password/${token}`;

    res.json({
      message: "Reset link sent",
      link: resetLink
    });

  } catch (error) {
    res.status(500).json(error);
  }
};

module.exports = { forgotPassword };
