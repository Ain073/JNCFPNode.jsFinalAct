const express = require("express");
const { requireAuth, requireRole } = require("../middleware/authMiddleware");
const { uploadPhoto } = require("../middleware/photoRules");
const {
    getTeachers,
    getTeacherById,
    createTeacher,
    updateTeacher,
    deleteTeacher
} = require("../controllers/teacherController");

const router = express.Router();

router.use(requireAuth);

// CREATE
router.post("/", requireRole("admin"), uploadPhoto, createTeacher);

// READ ALL
router.get("/", requireRole("admin", "teacher"), getTeachers);

// READ ONE
router.get("/:id", requireRole("admin", "teacher"), getTeacherById);

// UPDATE
router.put("/:id", requireRole("admin"), uploadPhoto, updateTeacher);

// DELETE
router.delete("/:id", requireRole("admin"), deleteTeacher);

module.exports = router;
