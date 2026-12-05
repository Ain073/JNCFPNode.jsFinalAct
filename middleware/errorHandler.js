const multer = require("multer");
const { deletePhotoFile } = require("./photoRules");

function errorHandler(err, req, res, next) {
    if (req.file) {
        deletePhotoFile(`/images/${req.file.filename}`);
    }

    if (err instanceof multer.MulterError) {
        const message =
            err.code === "LIMIT_FILE_SIZE"
                ? "Photo must be 2MB or smaller."
                : err.message;
        return res.status(400).json({ message });
    }

    if (err.code === 11000) {
        const duplicateField = Object.keys(err.keyValue || {})[0] || "Field";
        return res.status(409).json({
            message: `${duplicateField.charAt(0).toUpperCase() + duplicateField.slice(1)} already exists.`
        });
    }

    if (err.name === "ValidationError") {
        const messages = Object.values(err.errors).map((item) => item.message);
        return res.status(400).json({ message: messages.join(", ") });
    }

    if (err.name === "CastError") {
        return res.status(400).json({ message: "Invalid ID format." });
    }

    const statusCode = err.statusCode || 500;
    const message = err.message || "Internal server error.";
    res.status(statusCode).json({ message });
}

module.exports = errorHandler;
