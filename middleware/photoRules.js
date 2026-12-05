const fs = require("fs");
const path = require("path");
const multer = require("multer");

const IMAGES_DIR = path.join(__dirname, "..", "public", "images");
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2MB

fs.mkdirSync(IMAGES_DIR, { recursive: true });

const storage = multer.diskStorage({
    destination(req, file, cb) {
        fs.mkdirSync(IMAGES_DIR, { recursive: true });
        cb(null, IMAGES_DIR);
    },
    filename(req, file, cb) {
        const ext = path.extname(file.originalname).toLowerCase();
        const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : ".jpg";
        const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`;
        cb(null, uniqueName);
    }
});

function fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
        const error = new Error("Only JPG, PNG, and WEBP image files are allowed.");
        error.statusCode = 400;
        return cb(error);
    }

    cb(null, true);
}

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_FILE_SIZE_BYTES }
});

function deletePhotoFile(photoUrl) {
    if (!photoUrl || !photoUrl.startsWith("/images/")) return;

    const filename = path.basename(photoUrl);
    if (!filename || filename === ".gitkeep") return;

    const fullPath = path.join(IMAGES_DIR, filename);
    fs.unlink(fullPath, () => {});
}

module.exports = {
    uploadPhoto: upload.single("photo"),
    deletePhotoFile
};
