const { boolean } = require("joi");
const mongoose = require("mongoose");


const ServiceCategorySchema = new mongoose.Schema({
    name: { 
        type: String,
         trim: true, 
         maxlength: [100, "Name cannot exceed 100 characters"], 
         required: true 
        },
    isDelete: {
        type: Boolean,
        default: false,
    },    
});

module.exports = mongoose.model("ServiceCategory", ServiceCategorySchema);