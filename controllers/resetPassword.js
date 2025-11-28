const bcrypt = require('bcryptjs');
const ResetToken = require('../models/resetTokenSchema');
const Admin = require('../models/adminSchema');
const Teacher = require('../models/teacherSchema');
const Student = require('../models/studentSchema');

const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    const tokenData = await ResetToken.findOne({ token });

    if (!tokenData) return res.status(400).json({ message: "Invalid or expired token" });

    let userModel = null;
    if (tokenData.role === "admin") userModel = Admin;
    if (tokenData.role === "teacher") userModel = Teacher;
    if (tokenData.role === "student") userModel = Student;

    const hashedPassword = await bcrypt.hash(password, 10);

    await userModel.findByIdAndUpdate(tokenData.userId, { password: hashedPassword });

    await ResetToken.deleteOne({ token });

    res.json({ message: "Password reset successful!" });

  } catch (error) {
    res.status(500).json(error);
  }
};

module.exports = { resetPassword };
