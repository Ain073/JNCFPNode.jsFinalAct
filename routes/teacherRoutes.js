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

router.get("/", requireRole("admin", "teacher"), getTeachers);
router.get("/:id", requireRole("admin", "teacher"), getTeacherById);
router.post("/", requireRole("admin"), uploadPhoto, createTeacher);
router.put("/:id", requireRole("admin"), uploadPhoto, updateTeacher);
router.delete("/:id", requireRole("admin"), deleteTeacher);

module.exports = router;
