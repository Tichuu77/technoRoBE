const express = require('express');
const router = express.Router();
const {createService,
    getAllServices,
    getServiceById,
    updateService,
    deleteService,
    getServicesByCategory,
    getAllEngineers,
    getEngineerByIdAdmin,
    toggleEngineerVerification,
    toggleEngineerStatus,
    
} = require('../../controllers/admins/serviceController');
// const validateRequest = require('../middlewares/validateRequest');
const {
    createServiceSchema,
    updateServiceSchema,
    idParamSchema,
    querySchema
} = require('../../validations/serviceValidation');

const upload = require("../../utils/multer");
const { validateRequest } = require('../../middlewares/validateRequest');
const { authenticate, authorize } = require('../../middlewares/authMiddleware');


// Create Service
router.post(
  '/',
  authenticate, authorize("admin"),
  upload.fields([{ name: "images", maxCount: 5 }]),
  validateRequest(createServiceSchema, 'body'),
  createService
);

// Get All Services with Filtering & Pagination
router.get(
    '/',
    authenticate, authorize("admin"),
    validateRequest(querySchema, 'query'),
    getAllServices
);

// Get Service by ID
router.get(
    '/:id',
    authenticate, authorize("admin"),
    validateRequest(idParamSchema, 'params'),
    getServiceById
);

// Update Service
router.put(
    '/:id',
    authenticate, authorize("admin"),
    validateRequest(idParamSchema, 'params'),
     upload.fields([
        { name: "images", maxCount: 5 }
    ]),
    validateRequest(updateServiceSchema, 'body'),
       
    updateService
);

// Patch Service (partial update)
router.patch(
    '/:id',
    authenticate, authorize("admin"),
    validateRequest(idParamSchema, 'params'),
    validateRequest(updateServiceSchema, 'body'),
    updateService
);

// Delete Service
router.delete(
    '/:id',
    authenticate, authorize("admin"),
    validateRequest(idParamSchema, 'params'),
    deleteService
);

// Get Services by Category
router.get(
   
    '/category/:category',
     authenticate, authorize("admin"),
    getServicesByCategory
);




module.exports = router;