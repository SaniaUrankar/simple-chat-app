// backend/config/db.js
const mongoose = require("mongoose");

async function connectDB() {
  try {
    const URI = "mongodb://127.0.0.1:27017/simpleChatApp";

    await mongoose.connect(URI); // mongoose v6+ works without extra options

    console.log("MongoDB Connected ✓");
  } catch (err) {
    console.error("❌ MongoDB Connection Error:", err.message);
    process.exit(1);
  }
}

module.exports = connectDB;