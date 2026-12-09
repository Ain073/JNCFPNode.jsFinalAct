const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const Student = require("../models/Student");
const { deletePhotoFile } = require("../middleware/photoRules");

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function createHttpError(statusCode, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function validateStudentBody(body, requirePassword) {
    const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
    const middleName = typeof body.middleName === "string" ? body.middleName.trim() : "";
    const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const programRaw = typeof body.program === "string" ? body.program : body.course;
    const program = typeof programRaw === "string" ? programRaw.trim() : "";
    const yearLevel = Number(body.yearLevel);
    const password = typeof body.password === "string" ? body.password.trim() : "";

    if (!firstName || !lastName || !email || !program || !Number.isInteger(yearLevel) || yearLevel < 1 || yearLevel > 5) {
        return { error: "First name, last name, email, program, and yearLevel (1-5) are required." };
    }

    if (requirePassword && password.length < 6) {
        return { error: "Password is required and must be at least 6 characters." };
    }

    if (!requirePassword && password && password.length < 6) {
        return { error: "New password must be at least 6 characters." };
    }

    const name = [firstName, middleName, lastName].filter(Boolean).join(" ");
    return {
        data: { firstName, middleName, lastName, name, email, program, yearLevel },
        password
    };
}

function sanitizeStudent(studentDoc) {
    const obj = studentDoc.toObject();
    delete obj.password;
    return obj;
}

function parsePagination(query) {
    const rawPage = Number.parseInt(query.page, 10);
    const rawLimit = Number.parseInt(query.limit, 10);
    const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 10;
    return { page, limit };
}

async function getStudents(req, res, next) {
    try {
        const filter = {};
        const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
        const yearLevel = Number(req.query.yearLevel);

        if (search) {
            const regex = new RegExp(escapeRegex(search), "i");
            filter.$or = [
                { firstName: regex },
                { middleName: regex },
                { lastName: regex },
                { name: regex },
                { email: regex },
                { program: regex },
                { course: regex }
            ];
        }

        if (Number.isInteger(yearLevel) && yearLevel >= 1 && yearLevel <= 5) {
            filter.yearLevel = yearLevel;
        }

        const { page, limit } = parsePagination(req.query);
        const total = await Student.countDocuments(filter);
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const currentPage = Math.min(page, totalPages);
        const skip = (currentPage - 1) * limit;

        const students = await Student.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            count: students.length,
            total,
            pagination: {
                total,
                page: currentPage,
                limit,
                totalPages,
                hasPrev: currentPage > 1,
                hasNext: currentPage < totalPages
            },
            data: students
        });
    } catch (error) {
        next(error);
    }
}

async function getStudentById(req, res, next) {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return next(createHttpError(400, "Invalid student ID."));
        }

        const student = await Student.findById(req.params.id);
        if (!student) {
            return next(createHttpError(404, "Student not found."));
        }

        res.status(200).json({
            data: student
        });
    } catch (error) {
        next(error);
    }
}

async function createStudent(req, res, next) {
    try {
        const result = validateStudentBody(req.body || {}, true);
        if (result.error) {
            return next(createHttpError(400, result.error));
        }

        const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
        if (adminEmail && result.data.email === adminEmail) {
            return next(createHttpError(409, "That email is reserved for the admin account."));
        }

        result.data.password = await bcrypt.hash(result.password, 10);

        if (req.file) {
            result.data.photo = `/images/${req.file.filename}`;
        }

        const student = await Student.create(result.data);
        res.status(201).json({
            message: "Student created successfully.",
            data: sanitizeStudent(student)
        });
    } catch (error) {
        next(error);
    }
}

async function updateStudent(req, res, next) {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return next(createHttpError(400, "Invalid student ID."));
        }

        const result = validateStudentBody(req.body || {}, false);
        if (result.error) {
            return next(createHttpError(400, result.error));
        }

        const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
        if (adminEmail && result.data.email === adminEmail) {
            return next(createHttpError(409, "That email is reserved for the admin account."));
        }

        const existingStudent = await Student.findById(req.params.id);
        if (!existingStudent) {
            return next(createHttpError(404, "Student not found."));
        }

        if (result.password) {
            result.data.password = await bcrypt.hash(result.password, 10);
        }

        const oldPhoto = existingStudent.photo;
        if (req.file) {
            result.data.photo = `/images/${req.file.filename}`;
        } else if (req.body.removePhoto === "true") {
            result.data.photo = "";
        }

        const updatedStudent = await Student.findByIdAndUpdate(req.params.id, result.data, {
            returnDocument: "after",
            runValidators: true
        });

        if (oldPhoto && (req.file || req.body.removePhoto === "true")) {
            deletePhotoFile(oldPhoto);
        }

        res.status(200).json({
            message: "Student updated successfully.",
            data: updatedStudent
        });
    } catch (error) {
        next(error);
    }
}

async function deleteStudent(req, res, next) {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return next(createHttpError(400, "Invalid student ID."));
        }

        const student = await Student.findByIdAndDelete(req.params.id);
        if (!student) {
            return next(createHttpError(404, "Student not found."));
        }

        if (student.photo) {
            deletePhotoFile(student.photo);
        }

        res.status(200).json({
            message: "Student deleted successfully.",
            data: student
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    getStudents,
    getStudentById,
    createStudent,
    updateStudent,
    deleteStudent
};
