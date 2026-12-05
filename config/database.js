const mongoose = require("mongoose");

async function connectDatabase() {
    const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/StudentDB";

    try {
        await mongoose.connect(mongoUri);
        const target = mongoUri.startsWith("mongodb+srv://") ? "MongoDB Atlas" : "Local MongoDB";
        console.log(`Connected to ${target}`);
    } catch (error) {
        console.error("Database connection failed:", error.message);
        throw error;
    }
}

module.exports = connectDatabase;
