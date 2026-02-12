const validateMultipart = (schema) => {
    return (req, res, next) => {
      try {
        // Joi normally does not accept Object with null-prototype
        let body = {};
  
        // Convert req.body (null prototype object) into normal object
        for (let key in req.body) {
          body[key] = req.body[key];
        }
  
        // Try validating the parsed body
        const { error } = schema.validate(body, { abortEarly: false });
  
        if (error) {
          return res.status(400).json({
            success: false,
            message: "Validation error",
            errors: error.details.map((e) => ({
              field: e.path[0],
              message: e.message
            })),
          });
        }
  
        next();
      } catch (err) {
        return res.status(400).json({
          success: false,
          message: "Invalid request body format",
        });
      }
    };
  };
  
  module.exports = validateMultipart;
  