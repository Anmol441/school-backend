const mongoose = require("mongoose");

const resetTokenSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  role: { type: String, required: true }, 
  token: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 3600 } // expires in 1 hour
});

module.exports = mongoose.model("resetToken", resetTokenSchema);
