const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
    {
        firstName: {
            type: String,
            required: true,
            trim: true
        },
        middleName: {
            type: String,
            default: "",
            trim: true
        },
        lastName: {
            type: String,
            required: true,
            trim: true
        },
        name: {
            type: String,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true
        },
        program: {
            type: String,
            required: true,
            trim: true
        },
        yearLevel: {
            type: Number,
            required: true,
            min: 1,
            max: 5
        },
        password: {
            type: String,
            required: true,
            select: false
        },
        photo: {
            type: String,
            default: ""
        }
    },
    { timestamps: true }
);

const Student = mongoose.model("Student", studentSchema);

module.exports = Student;
