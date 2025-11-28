const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    rollNum: {
        type: Number,
        required: true
    },

    // NEW FIELDS
    email: {
        type: String,
        required: true
    },
    phone: {
        type: String,
        default: ""
    },
    address: {
        type: String,
        default: ""
    },
    course: {
        type: String,
        default: ""
    },
    profilePic: {
        type: String,
        default: ""
    },

    password: {
        type: String,
        required: true
    },

    sclassName: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'sclass',
        required: true,
    },
    school: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'admin',
        required: true,
    },

    role: {
        type: String,
        default: "Student"
    },

    // existing exam result
    // examResult: [
    //     {
    //         subName: {
    //             type: mongoose.Schema.Types.ObjectId,
    //             ref: 'subject',
    //         },
    //         marksObtained: {
    //             type: Number,
    //             default: 0
    //         }
    //     }
    // ],
// models/studentSchema.js
examResult: [
  {
    subName: { type: mongoose.Schema.Types.ObjectId, ref: "Subject" },
    marksObtained: Number,
    examType: { type: String, enum: ["Test", "Half-Yearly", "Final","Other"] },
  },
],

    // existing attendance
    attendance: [{
        date: {
            type: Date,
            required: true
        },
        status: {
            type: String,
            enum: ['Present', 'Absent'],
            required: true
        },
        subName: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'subject',
            required: true
        }
    }]
});

module.exports = mongoose.model("student", studentSchema);
