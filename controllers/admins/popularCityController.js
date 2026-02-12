const PopularCity = require("../../models/popularCities");
const { Country, State: CSCState, City: CSCCity } = require("country-state-city");
const { getLatLngFromAddress } = require("../../utils/geocode");


//Create New City
exports.addCity = async (req, res) => {
  try {
    const {
      city,
      state,
      mobile,
      email,

      // OPTIONAL EXTRA FIELDS
      overview,
      features,
      installation,
      servedCustomers,
      reviews,
      faqs,
      storeLocations
    } = req.body;

    // BASIC VALIDATION
    if (!city || !state || !mobile || !email) {
      return res.status(400).json({
        success: false,
        message: "City, State, Mobile and Email are required",
      });
    }

    // VALIDATE STATE
    let matchedState = null;
    const countries = Country.getAllCountries();

    for (const country of countries) {
      const states = CSCState.getStatesOfCountry(country.isoCode);
      const foundState = states.find(
        (s) => s.name.toLowerCase() === state.toLowerCase()
      );
      if (foundState) {
        matchedState = foundState;
        break;
      }
    }

    if (!matchedState) {
      return res.status(400).json({
        success: false,
        message: "Invalid state name",
      });
    }

    // VALIDATE CITY
    const cities = CSCCity.getCitiesOfState(
      matchedState.countryCode,
      matchedState.isoCode
    );

    const matchedCity = cities.find(
      (c) => c.name.toLowerCase() === city.toLowerCase()
    );

    if (!matchedCity) {
      return res.status(400).json({
        success: false,
        message: "Invalid city for selected state",
      });
    }

    const profileReviewImage = req.file
  ? `/uploads/cities/${req.file.filename}`
  : null;


  let finalReviews = [];

if (reviews) {
  const parsedReview =
    typeof reviews === "string" ? JSON.parse(reviews) : reviews;

  finalReviews.push({
    customerName: parsedReview.customerName,
    location: parsedReview.location,
    rating: parsedReview.rating,
    reviewText: parsedReview.reviewText,
    profileImage: profileReviewImage, // ✅ yahin image attach
  });
}
    // DUPLICATE CHECK
    const existingCity = await PopularCity.findOne({
      city: matchedCity.name,
    });

    if (existingCity) {
      return res.status(400).json({
        success: false,
        message: "City already exists",
      });
    }

    // AUTO WHATSAPP LINK
    const whatsAppLink = `https://wa.me/${mobile}`;

       // 🔹 Process store locations (lat/lng + google map)
       let processedStores = [];

       if (Array.isArray(storeLocations)) {
         for (const store of storeLocations) {
           const { lat, lng } = await getLatLngFromAddress(store.fullAddress);
   
           processedStores.push({
             ...store,
             latitude: lat,
             longitude: lng,
             googleMapLink: `https://www.google.com/maps?q=${lat},${lng}`
           });
         }
       }

    // SAVE ALL DATA
    const newCity = await PopularCity.create({
      city: matchedCity.name,
      state: matchedState.name,
      mobile,
      email,
      whatsAppLink,

      overview,
      features,
      installation,
      servedCustomers,
      reviews:finalReviews,
      faqs,
      storeLocations: processedStores,

      createdBy: req.user?.id,
    });

    return res.status(201).json({
      success: true,
      message: "City added successfully",
      data: newCity,
    });
  } catch (error) {
    console.error("Add City Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


exports.getAllCities = async (req, res) => {
  try {
    let {
      page = 1,
      limit = 10,
      search = "",
      sortOrder = "desc"
    } = req.query;

    page = parseInt(page);
    limit = parseInt(limit);
    const skip = (page - 1) * limit;

    const sortOption = sortOrder === "asc" ? { createdAt: 1 } : { createdAt: -1 };

    const filter = {};

    if (search) {
      filter.city = { $regex: search, $options: "i" };
    }

    const [totalCities, cities] = await Promise.all([
      PopularCity.countDocuments(filter),
      PopularCity.find(filter)
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
    ]);

    return res.status(200).json({
      success: true,
      message: "All Cities Fetched Successfully",
      totalCities,
      totalPages: Math.ceil(totalCities / limit),
      currentPage: page,
      previous: page > 1,
      next: page < Math.ceil(totalCities / limit),
      cities
    });

  } catch (error) {
    console.error("Failed To Get All Cities", error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// Get single city by ID
exports.getCityById = async (req, res) => {
  try {
    const {id} = req.params;
    const city = await PopularCity.findById(id);

    if(!city){
      return res.status(404).json({
        success:false, 
        message:"City Not Found"
      });
    }

   return res.json({ 
      success: true, 
      message:"City fetched By Id Successfully",
      city 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message });
  }
};


//getCitiesByState  controller
exports.getCitiesByState = async (req, res) => {
  try {
    const { state } = req.query;

    if (!state) {
      return res.status(400).json({
        success: false,
        message: "State name is required"
      });
    }

    // 🇮🇳 India ISO Code
    const INDIA_ISO_CODE = "IN";

    // Get all states of India only
    const states = CSCState.getStatesOfCountry(INDIA_ISO_CODE);

    const matchedState = states.find(
      s => s.name.toLowerCase() === state.toLowerCase()
    );

    if (!matchedState) {
      return res.status(404).json({
        success: false,
        message: "Invalid Indian state name"
      });
    }

    // Get cities of the matched Indian state
    const cities = CSCCity.getCitiesOfState(
      matchedState.countryCode, // IN
      matchedState.isoCode
    ).map(city => ({
      name: city.name
    }));

    return res.status(200).json({
      success: true,
      message: `All cities of ${matchedState.name} fetched successfully`,
      state: matchedState.name,
      country: "India",
      total: cities.length,
      cities
    });

  } catch (error) {
    console.error("Error fetching cities:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch cities",
      error: error.message
    });
  }
};



// Get ALL Indian States
exports.getAllStates = async (req, res) => {
  try {

    const states = CSCState.getStatesOfCountry("IN").map(s => ({
      name: s.name,
      isoCode: s.isoCode
    }));

    return res.status(200).json({
      success: true,
      message: "Indian states fetched successfully",
      total: states.length,
      states
    });

  } catch (error) {
    console.error("Error fetching states:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch Indian states",
      error: error.message
    });
  }
};



exports.updateCityById = async (req, res) => {
  try {
    const { id } = req.params;

    // 🔹 Clone full body (so ANY field can update)
    const updateData = { ...req.body };

    const { city, state, storeLocations } = req.body;

    /* ===============================
       1️⃣ CITY + STATE VALIDATION
       =============================== */
    if (city || state) {
      if (!city || !state) {
        return res.status(400).json({
          success: false,
          message: "Both city and state are required together",
        });
      }

      // 🇮🇳 Indian states only
      const states = CSCState.getStatesOfCountry("IN");

      const matchedState = states.find(
        (s) => s.name.toLowerCase() === state.toLowerCase()
      );

      if (!matchedState) {
        return res.status(400).json({
          success: false,
          message: "Invalid Indian state",
        });
      }

      const cities = CSCCity.getCitiesOfState(
        "IN",
        matchedState.isoCode
      );

      const matchedCity = cities.find(
        (c) => c.name.toLowerCase() === city.toLowerCase()
      );

      if (!matchedCity) {
        return res.status(400).json({
          success: false,
          message: `${city} does not belong to ${matchedState.name}`,
        });
      }

      // ✅ overwrite validated values
      updateData.city = matchedCity.name;
      updateData.state = matchedState.name;
    }

    /* ===============================
       2️⃣ STORE LOCATIONS PROCESSING
       =============================== */
    if (Array.isArray(storeLocations)) {
      const processedStores = [];

      for (const store of storeLocations) {
        if (store.fullAddress) {
          const { lat, lng } = await getLatLngFromAddress(store.fullAddress);

          processedStores.push({
            ...store,
            latitude: lat,
            longitude: lng,
            googleMapLink: `https://www.google.com/maps?q=${lat},${lng}`,
          });
        } else {
          processedStores.push(store);
        }
      }

      updateData.storeLocations = processedStores;
    }

    /* ===============================
       3️⃣ SECURITY CLEANUP
       =============================== */
    delete updateData._id;
    delete updateData.createdBy;
    delete updateData.createdAt;

    /* ===============================
       4️⃣ UPDATE DATABASE
       =============================== */
    const updatedCity = await PopularCity.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedCity) {
      return res.status(404).json({
        success: false,
        message: "City not found",
      });
    }

    return res.json({
      success: true,
      message: "Popular city updated successfully",
      data: updatedCity,
    });

  } catch (error) {
    console.error("Update City Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};




//delete city by id
exports.deleteCityById = async (req, res) => {
  try {
    const {id} = req.params;
    const city = await PopularCity.findByIdAndDelete(id);
    if (!city){
      return res.status(404).json({ 
        success: false, 
        message: "City not found"
       });
    }
    return res.json({ 
      success: true, 
      message: "City deleted successfully" 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

// Toggle active status
exports.toggleActive = async (req, res) => {
  try {
    const city = await PopularCity.findById(req.params.id);
    if (!city)
      return res.status(404).json({ success: false, message: "City not found" });

    city.isActive = !city.isActive;
    await city.save();

    res.json({ success: true, message: "Status updated", city });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getPopularCityContacts = async (req, res) => {
  try {
    const cities = await PopularCity.find({})
      .select("city mobile email whatsAppLink");

    res.status(200).json({
      success: true,
      message: "Popular city contact details fetched successfully",
      data: cities.map(city => ({
        _id: city._id,
        city: city.city,
        contactNumber: city.mobile,
        contactEmail: city.email,
        whatsappLink: city.whatsAppLink
      }))
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};



