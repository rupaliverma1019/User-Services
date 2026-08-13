require("dotenv").config();

const express = require("express");
const cors = require("cors");

const { connectDB } = require("./src/config/db");

const userRoutes = require("./src/routes/userRoutes");

const app = express();

app.use(cors());

app.use(express.json());

connectDB();

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "User Service is running",
  });
});

app.use(
  "/api/v1/users",
  userRoutes
);

const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
  console.log(
    `User Service running on port ${PORT}`
  );
});