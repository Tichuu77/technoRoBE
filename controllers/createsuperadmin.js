require("dotenv").config({ path: require("path").join(__dirname, "../.env") });

const connectDB = require("../database/db");
const Admin = require("../models/adminModel");

console.log("ENV URI:", process.env.MONGODB_URI);

connectDB();

(async () => {
  try {
    const admin = await Admin.create({
      name: "Super Admin",
      email: "super1@gmail.com",
      mobile: "8458907980",
      password: "123456",
      role: "admin",
      status: "active"
    });

    console.log("Super Admin Created:", admin);
    process.exit();
  } catch (err) {
    console.log(err);
    process.exit();
  }
})();
