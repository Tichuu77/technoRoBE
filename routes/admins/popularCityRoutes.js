const express = require("express");
const router = express.Router();
const upload=require("../../utils/multer");

const {
    addCity,
    getAllCities,
    getCityById,
    updateCityById,
    deleteCityById,
    getCitiesByState,
    getAllStates,
    toggleActive,
    getPopularCityContacts
   
    
} = require("../../controllers/admins/popularCityController");
const { authenticate, authorize } = require("../../middlewares/authMiddleware");

//addcity
router.post("/addCity",upload.single("profileImage"),  addCity);

//get All Cities
router.get("/getAllCities", getAllCities);

//get city by states
router.get("/getCitiesByState", getCitiesByState);

//get all states
router.get("/getAllStates", getAllStates);

//get City By Id
router.get("/getCityById/:id", getCityById);

//get some details
router.get("/contacts",getPopularCityContacts);

//update City By Id
router.put("/updateCityById/:id", updateCityById);

//delete City 
router.delete("/deleteCityById/:id", deleteCityById);


router.patch("/:id/toggle", toggleActive);





  

module.exports = router;