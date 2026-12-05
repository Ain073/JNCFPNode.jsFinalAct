const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const { getJwtSecret, requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

const COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 8 * 60 * 60 * 1000
};

function buildFullName(record) {
    return (
        [record.firstName, record.middleName, record.lastName].filter(Boolean).join(" ") ||
        record.name ||
        record.email
    );
}

async function verifyAdminPassword(inputPassword, configuredPassword) {
    if (!configuredPassword) return false;
    if (configuredPassword.startsWith("$2a$") || configuredPassword.startsWith("$2b$")) {
        return bcrypt.compare(inputPassword, configuredPassword);
    }
    return inputPassword === configuredPassword;
}

router.post("/login", async (req, res, next) => {
    try {
        const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
        const password = typeof req.body.password === "string" ? req.body.password : "";

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required." });
        }

        const adminEmail = (process.env.ADMIN_EMAIL || "admin@school.com").trim().toLowerCase();
        const adminPassword = process.env.ADMIN_PASSWORD || "admin123";
        const adminName = process.env.ADMIN_NAME || "System Admin";

        let user = null;

        if (email === adminEmail) {
            const isAdminValid = await verifyAdminPassword(password, adminPassword);
            if (isAdminValid) {
                user = {
                    id: "admin",
                    name: adminName,
                    email: adminEmail,
                    role: "admin"
                };
            }
        } else {
            const teacher = await Teacher.findOne({ email }).select("+password");
            if (teacher && teacher.password && (await bcrypt.compare(password, teacher.password))) {
                user = {
                    id: teacher._id.toString(),
                    name: buildFullName(teacher),
                    email: teacher.email,
                    role: "teacher"
                };
            } else {
                const student = await Student.findOne({ email }).select("+password");
                if (student && student.password && (await bcrypt.compare(password, student.password))) {
                    user = {
                        id: student._id.toString(),
                        name: buildFullName(student),
                        email: student.email,
                        role: "student"
                    };
                }
            }
        }

        if (!user) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        const token = jwt.sign(user, getJwtSecret(), { expiresIn: "8h" });
        res.cookie("token", token, COOKIE_OPTIONS);

        res.status(200).json({
            message: "Login successful.",
            user
        });
    } catch (error) {
        next(error);
    }
});

router.post("/logout", (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production"
    });
    res.status(200).json({ message: "Logged out successfully." });
});

router.get("/me", requireAuth, async (req, res, next) => {
    try {
        if (req.user.role === "student") {
            const student = await Student.findById(req.user.id);
            if (!student) {
                return res.status(401).json({ message: "Account not found." });
            }
            return res.status(200).json({
                user: {
                    ...req.user,
                    name: buildFullName(student),
                    email: student.email
                },
                profile: student
            });
        }

        res.status(200).json({ user: req.user });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
