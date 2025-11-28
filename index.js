const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const dotenv = require("dotenv");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json({ limit: '10mb' }));
app.use(cors());

// Routes
const Routes = require("./routes/route.js");
const contactRoutes = require("./routes/contactRoutes.js");

app.use("/school", contactRoutes);
app.use("/", Routes);

// MongoDB Connection
mongoose
  .connect(process.env.MONGO_URL, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.log("Database connection error:", err));

// Start Server
app.listen(PORT, () => {
  console.log(`Server started at port: ${PORT}`);
});
