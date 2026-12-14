const express = require("express");
const { requireAuth, requireRole } = require("../middleware/authMiddleware");
const { uploadPhoto } = require("../middleware/photoRules");
const {
    getStudents,
    getStudentById,
    createStudent,
    updateStudent,
    deleteStudent
} = require("../controllers/studentController");

const router = express.Router();

router.use(requireAuth, requireRole("admin", "teacher"));

// CREATE
router.post("/", uploadPhoto, createStudent);

// READ ALL
router.get("/", getStudents);

// READ ONE
router.get("/:id", getStudentById);

// UPDATE
router.put("/:id", uploadPhoto, updateStudent);

// DELETE
router.delete("/:id", deleteStudent);

module.exports = router;
