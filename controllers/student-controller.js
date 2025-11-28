const bcrypt = require('bcrypt');
const Student = require('../models/studentSchema.js');
const Subject = require('../models/subjectSchema.js');
const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");


const studentRegister = async (req, res) => {
  try {
    const { name, rollNum, password, sclassName, adminID, email } = req.body;

    // Validate required fields
    if (!name || !rollNum || !password || !sclassName || !adminID || !email) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    // Ensure referenced admin and class exist (avoid orphan references)
    const adminExists = await Admin.findById(adminID);
    const classExists = await Sclass.findById(sclassName);

    if (!adminExists) {
      return res.status(400).json({ success: false, message: "Invalid admin/school ID" });
    }
    if (!classExists) {
      return res.status(400).json({ success: false, message: "Invalid class ID" });
    }

    // Check duplicate rollNum in same school & class
    const existingStudent = await Student.findOne({
      rollNum,
      school: adminID,
      sclassName,
    });

    if (existingStudent) {
      return res.status(409).json({ success: false, message: "Roll Number already exists" });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPass = await bcrypt.hash(password, salt);

    // Create new student object with only allowed fields (avoid unexpected fields)
    const studentData = {
      name,
      rollNum,
      email,
      password: hashedPass,
      sclassName,
      school: adminID,
      role: "Student",
      attendance: Array.isArray(req.body.attendance) ? req.body.attendance : [],
      phone: req.body.phone || "",
      address: req.body.address || "",
      profilePic: req.body.profilePic || "",
      course: req.body.course || "",
      examResult: Array.isArray(req.body.examResult) ? req.body.examResult : [],
    };

    const student = new Student(studentData);
    const result = await student.save();

    // hide password
    result.password = undefined;

    // Respond with consistent success shape
    return res.status(201).json({
      success: true,
      message: "Student registered",
      student: result,
      school: result.school,
    });
  } catch (err) {
    console.error("studentRegister error:", err);
    return res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};

const studentLogIn = async (req, res) => {
    try {
        let student = await Student.findOne({ rollNum: req.body.rollNum, name: req.body.studentName });
        if (student) {
            const validated = await bcrypt.compare(req.body.password, student.password);
            if (validated) {
                student = await student.populate("school", "schoolName")
                student = await student.populate("sclassName", "sclassName")
                student.password = undefined;
                student.examResult = undefined;
                student.attendance = undefined;
                res.send(student);
            } else {
                res.send({ message: "Invalid password" });
            }
        } else {
            res.send({ message: "Student not found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const getStudents = async (req, res) => {
    try {
        let students = await Student.find({ school: req.params.id }).populate("sclassName", "sclassName");
        if (students.length > 0) {
            let modifiedStudents = students.map((student) => {
                return { ...student._doc, password: undefined };
            });
            res.send(modifiedStudents);
        } else {
            res.send({ message: "No students found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const getStudentDetail = async (req, res) => {
    try {
        let student = await Student.findById(req.params.id)
            .populate("school", "schoolName")
            .populate("sclassName", "sclassName")
            .populate("examResult.subName", "subName")
            .populate("attendance.subName", "subName sessions");
        if (student) {
            student.password = undefined;
            res.send(student);
        }
        else {
            res.send({ message: "No student found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
}

const deleteStudent = async (req, res) => {
    try {
        const result = await Student.findByIdAndDelete(req.params.id)
        res.send(result)
    } catch (error) {
        res.status(500).json(err);
    }
}

const deleteStudents = async (req, res) => {
    try {
        const result = await Student.deleteMany({ school: req.params.id })
        if (result.deletedCount === 0) {
            res.send({ message: "No students found to delete" })
        } else {
            res.send(result)
        }
    } catch (error) {
        res.status(500).json(err);
    }
}

const deleteStudentsByClass = async (req, res) => {
    try {
        const result = await Student.deleteMany({ sclassName: req.params.id })
        if (result.deletedCount === 0) {
            res.send({ message: "No students found to delete" })
        } else {
            res.send(result)
        }
    } catch (error) {
        res.status(500).json(err);
    }
}

const updateStudent = async (req, res) => {
  try {
    if (req.body.password) {
      const salt = await bcrypt.genSalt(10);
      req.body.password = await bcrypt.hash(req.body.password, salt);
    }
    let result = await Student.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );

    if (result) {
      result.password = undefined;
      return res.json(result);
    } else {
      return res.status(404).json({ message: "Student not found" });
    }
  } catch (error) {
    console.error("updateStudent error:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

const updateExamResult = async (req, res) => {
    const { subName, marksObtained } = req.body;

    try {
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.send({ message: 'Student not found' });
        }

        const existingResult = student.examResult.find(
            (result) => result.subName.toString() === subName
        );

        if (existingResult) {
            existingResult.marksObtained = marksObtained;
        } else {
            student.examResult.push({ subName, marksObtained });
        }

        const result = await student.save();
        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const studentAttendance = async (req, res) => {
    const { subName, status, date } = req.body;

    try {
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.send({ message: 'Student not found' });
        }

        const subject = await Subject.findById(subName);

        const existingAttendance = student.attendance.find(
            (a) =>
                a.date.toDateString() === new Date(date).toDateString() &&
                a.subName.toString() === subName
        );

        if (existingAttendance) {
            existingAttendance.status = status;
        } else {
            // Check if the student has already attended the maximum number of sessions
            const attendedSessions = student.attendance.filter(
                (a) => a.subName.toString() === subName
            ).length;

            if (attendedSessions >= subject.sessions) {
                return res.send({ message: 'Maximum attendance limit reached' });
            }

            student.attendance.push({ date, status, subName });
        }

        const result = await student.save();
        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const clearAllStudentsAttendanceBySubject = async (req, res) => {
    const subName = req.params.id;

    try {
        const result = await Student.updateMany(
            { 'attendance.subName': subName },
            { $pull: { attendance: { subName } } }
        );
        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const clearAllStudentsAttendance = async (req, res) => {
    const schoolId = req.params.id

    try {
        const result = await Student.updateMany(
            { school: schoolId },
            { $set: { attendance: [] } }
        );

        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const removeStudentAttendanceBySubject = async (req, res) => {
    const studentId = req.params.id;
    const subName = req.body.subId

    try {
        const result = await Student.updateOne(
            { _id: studentId },
            { $pull: { attendance: { subName: subName } } }
        );

        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};


const removeStudentAttendance = async (req, res) => {
    const studentId = req.params.id;

    try {
        const result = await Student.updateOne(
            { _id: studentId },
            { $set: { attendance: [] } }
        );

        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};
// =====================================
//   STUDENT PROFILE CONTROLLER PART
// =====================================

// Get logged-in student profile
const getStudentProfile = async (req, res) => {
  try {
    const student = await Student.findById(req.user.id)
      .select("-password")
      .populate("school", "schoolName")
      .populate("sclassName", "sclassName");

    if (!student) return res.status(404).json({ message: "Student not found" });

    res.json(student);
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};


// Update profile details
const updateStudentProfile = async (req, res) => {
  try {
    const allowedUpdates = ["name", "email", "phone", "address"];
    const updates = {};

    allowedUpdates.forEach((field) => {
      if (req.body[field]) updates[field] = req.body[field];
    });

    const updatedStudent = await Student.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true }
    ).select("-password");

    res.json(updatedStudent);
  } catch (error) {
    res.status(500).json({ message: "Unable to update profile", error });
  }
};


// Change password
const changeStudentPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const student = await Student.findById(req.user.id);

    if (!student) return res.status(404).json({ message: "Student not found" });

    const valid = await bcrypt.compare(currentPassword, student.password);
    if (!valid)
      return res.status(400).json({ message: "Current password is incorrect" });

    const salt = await bcrypt.genSalt(10);
    student.password = await bcrypt.hash(newPassword, salt);

    await student.save();

    res.json({ message: "Password changed successfully" });
  } catch (error) {
    res.status(500).json({ message: "Unable to change password", error });
  }
};


// Upload Profile Picture
const uploadProfilePicture = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const updated = await Student.findByIdAndUpdate(
      req.user.id,
      { profilePic: req.file.filename },
      { new: true }
    ).select("-password");

    res.json({
      message: "Profile picture updated",
      profilePic: req.file.filename,
      student: updated,
    });
  } catch (error) {
    res.status(500).json({ message: "Error uploading profile picture", error });
  }
};


// Download Student ID Card (PDF)
const downloadIDCard = async (req, res) => {
  try {
    const student = await Student.findById(req.user.id)
      .populate("school", "schoolName")
      .populate("sclassName", "sclassName");

    if (!student) return res.status(404).json({ message: "Student not found" });

    const doc = new PDFDocument();
    const filePath = path.join(
      __dirname,
      `../downloads/ID-${student._id}.pdf`
    );

    doc.pipe(fs.createWriteStream(filePath));

    // ID CARD CONTENT
    doc.fontSize(20).text("Student ID Card", { align: "center" });
    doc.moveDown();

    doc.fontSize(14).text(`Name: ${student.name}`);
    doc.text(`Roll No: ${student.rollNum}`);
    doc.text(`Class: ${student.sclassName.sclassName}`);
    doc.text(`School: ${student.school.schoolName}`);
    doc.moveDown();

    if (student.profilePic) {
      const picPath = path.join(
        __dirname,
        "../uploads/studentProfiles/",
        student.profilePic
      );
      if (fs.existsSync(picPath)) {
        doc.image(picPath, { width: 100, align: "center" });
      }
    }

    doc.end();

    doc.on("finish", () => {
      res.download(filePath);
    });
  } catch (error) {
    res.status(500).json({ message: "Error generating ID card", error });
  }
};






module.exports = {
    studentRegister,
    studentLogIn,
    getStudents,
    getStudentDetail,
    deleteStudents,
    deleteStudent,
    updateStudent,
    studentAttendance,
    deleteStudentsByClass,
    updateExamResult,
    clearAllStudentsAttendanceBySubject,
    clearAllStudentsAttendance,
    removeStudentAttendanceBySubject,
    removeStudentAttendance,

    // NEW EXPORTS
    getStudentProfile,
    updateStudentProfile,
    changeStudentPassword,
    uploadProfilePicture,
    downloadIDCard,
    updateExamResult,
};


