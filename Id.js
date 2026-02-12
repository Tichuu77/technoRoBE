require("dotenv").config();
const mongoose = require("mongoose");
const AMCPlan = require("./models/amcPlanModel.js");

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("MongoDB connected");

    return AMCPlan.find({}); // ✅ model pe find
  })
  .then(plans => {
    console.log(plans.map(p => ({id: p._id, name: p.name})));
    process.exit();
  })
  .catch(err => console.log(err));
