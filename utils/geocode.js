const axios = require("axios");

const OPENCAGE_API_KEY = process.env.OPENCAGE_API_KEY;

exports.getLatLngFromAddress = async (address) => {
  const url = `https://api.opencagedata.com/geocode/v1/json`;

  const response = await axios.get(url, {
    params: {
      q: address,
      key: OPENCAGE_API_KEY,
      limit: 1
    }
  });

  if (!response.data.results.length) {
    throw new Error("Unable to fetch location from address");
  }

  const { lat, lng } = response.data.results[0].geometry;

  return { lat, lng };
};
