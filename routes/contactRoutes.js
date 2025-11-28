const express = require("express");
const router = express.Router();
const Contact = require("../models/Contact");

// POST: Save contact form
router.post("/contact", async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    const newContact = new Contact({ name, email, subject, message });
    await newContact.save();

    res.json({ success: true, message: "Message sent successfully!" });
  } catch (error) {
    res.json({ success: false, message: "Error saving message" });
  }
});

// GET: All messages
router.get("/contact/all", async (req, res) => {
  try {
    const data = await Contact.find().sort({ createdAt: -1 });
    res.json({ success: true, data });
  } catch (error) {
    res.json({ success: false, message: "Error fetching messages" });
  }
});

// ✅ ADD THIS LINE
module.exports = router;
