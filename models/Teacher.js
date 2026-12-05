const mongoose = require("mongoose");

const teacherSchema = new mongoose.Schema(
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
        department: {
            type: String,
            required: true,
            trim: true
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

const Teacher = mongoose.model("Teacher", teacherSchema);

module.exports = Teacher;
