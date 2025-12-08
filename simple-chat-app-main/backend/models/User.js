const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  avatarUrl: String,
  status: { type: String, default: 'offline' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("User", userSchema);
