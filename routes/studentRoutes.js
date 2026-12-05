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

router.get("/", getStudents);
router.get("/:id", getStudentById);
router.post("/", uploadPhoto, createStudent);
router.put("/:id", uploadPhoto, updateStudent);
router.delete("/:id", deleteStudent);

module.exports = router;
