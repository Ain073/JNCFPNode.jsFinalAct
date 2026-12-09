const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const Teacher = require("../models/Teacher");
const { deletePhotoFile } = require("../middleware/photoRules");

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function createHttpError(statusCode, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function validateTeacherBody(body, requirePassword) {
    const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
    const middleName = typeof body.middleName === "string" ? body.middleName.trim() : "";
    const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const department = typeof body.department === "string" ? body.department.trim() : "";
    const password = typeof body.password === "string" ? body.password.trim() : "";

    if (!firstName || !lastName || !email || !department) {
        return { error: "First name, last name, email, and department are required." };
    }

    if (requirePassword && password.length < 6) {
        return { error: "Password is required and must be at least 6 characters." };
    }

    if (!requirePassword && password && password.length < 6) {
        return { error: "New password must be at least 6 characters." };
    }

    const name = [firstName, middleName, lastName].filter(Boolean).join(" ");
    return {
        data: { firstName, middleName, lastName, name, email, department },
        password
    };
}

function sanitizeTeacher(teacherDoc) {
    const obj = teacherDoc.toObject();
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

async function getTeachers(req, res, next) {
    try {
        const filter = {};
        const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
        const department = typeof req.query.department === "string" ? req.query.department.trim() : "";

        if (search) {
            const regex = new RegExp(escapeRegex(search), "i");
            filter.$or = [
                { firstName: regex },
                { middleName: regex },
                { lastName: regex },
                { name: regex },
                { email: regex },
                { department: regex }
            ];
        }

        if (department) {
            filter.department = new RegExp(`^${escapeRegex(department)}$`, "i");
        }

        const { page, limit } = parsePagination(req.query);
        const total = await Teacher.countDocuments(filter);
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const currentPage = Math.min(page, totalPages);
        const skip = (currentPage - 1) * limit;

        const teachers = await Teacher.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            count: teachers.length,
            total,
            pagination: {
                total,
                page: currentPage,
                limit,
                totalPages,
                hasPrev: currentPage > 1,
                hasNext: currentPage < totalPages
            },
            data: teachers
        });
    } catch (error) {
        next(error);
    }
}

async function getTeacherById(req, res, next) {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return next(createHttpError(400, "Invalid teacher ID."));
        }

        const teacher = await Teacher.findById(req.params.id);
        if (!teacher) {
            return next(createHttpError(404, "Teacher not found."));
        }

        res.status(200).json({
            data: teacher
        });
    } catch (error) {
        next(error);
    }
}

async function createTeacher(req, res, next) {
    try {
        const result = validateTeacherBody(req.body || {}, true);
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

        const teacher = await Teacher.create(result.data);
        res.status(201).json({
            message: "Teacher created successfully.",
            data: sanitizeTeacher(teacher)
        });
    } catch (error) {
        next(error);
    }
}

async function updateTeacher(req, res, next) {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return next(createHttpError(400, "Invalid teacher ID."));
        }

        const result = validateTeacherBody(req.body || {}, false);
        if (result.error) {
            return next(createHttpError(400, result.error));
        }

        const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
        if (adminEmail && result.data.email === adminEmail) {
            return next(createHttpError(409, "That email is reserved for the admin account."));
        }

        const existingTeacher = await Teacher.findById(req.params.id);
        if (!existingTeacher) {
            return next(createHttpError(404, "Teacher not found."));
        }

        if (result.password) {
            result.data.password = await bcrypt.hash(result.password, 10);
        }

        const oldPhoto = existingTeacher.photo;
        if (req.file) {
            result.data.photo = `/images/${req.file.filename}`;
        } else if (req.body.removePhoto === "true") {
            result.data.photo = "";
        }

        const updatedTeacher = await Teacher.findByIdAndUpdate(req.params.id, result.data, {
            returnDocument: "after",
            runValidators: true
        });

        if (oldPhoto && (req.file || req.body.removePhoto === "true")) {
            deletePhotoFile(oldPhoto);
        }

        res.status(200).json({
            message: "Teacher updated successfully.",
            data: updatedTeacher
        });
    } catch (error) {
        next(error);
    }
}

async function deleteTeacher(req, res, next) {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return next(createHttpError(400, "Invalid teacher ID."));
        }

        const teacher = await Teacher.findByIdAndDelete(req.params.id);
        if (!teacher) {
            return next(createHttpError(404, "Teacher not found."));
        }

        if (teacher.photo) {
            deletePhotoFile(teacher.photo);
        }

        res.status(200).json({
            message: "Teacher deleted successfully.",
            data: teacher
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    getTeachers,
    getTeacherById,
    createTeacher,
    updateTeacher,
    deleteTeacher
};
