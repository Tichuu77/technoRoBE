const PopularCity = require("../../models/popularCities");
const Service = require("../../models/serviceModel");

exports.getCityDetailsByName = async (req, res) => {
  try {
    const { city } = req.params;

    const cityData = await PopularCity.findOne({
      city: { $regex: `^${city}$`, $options: "i" } // case-insensitive
    });

    if (!cityData) {
      return res.status(404).json({
        success: false,
        message: "City not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: cityData
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// ✅ GET only city names (Customer side)


// ✅ CUSTOMER – Get only city names
exports.getOnlyCityName = async (req, res) => {
  try {
    const cities = await PopularCity.find({
      isActive: true   // very important
    }).select("city -_id");

    res.status(200).json({
      success: true,
      message: "City list fetched successfully",
      data: cities
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.getAllServicesForCustomer = async (req, res) => {
    try {
      const services = await Service.find({
        status: "active"
      }).select(
        "name category price discount rating reviews description images"
      );
  
      const formattedServices = services.map(service => {
        const price = Number(service.price);
        const discount = Number(service.discount || 0);
  
        const finalPrice = discount
          ? price - (price * discount) / 100
          : price;
  
        return {
          id: service._id,
          name: service.name,
          category: service.category,
          rating: service.rating,
          reviews: service.reviews,
          description: service.description,
          image: service.images?.[0] || "",
          price,
          discount,
          finalPrice
        };
      });
  
      res.status(200).json({
        success: true,
        services: formattedServices
      });
  
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  };