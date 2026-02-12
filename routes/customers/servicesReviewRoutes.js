

const express = require('express');
const router = express.Router();
const {getMyServiceReviews,
    addServiceReview,
    updateServiceReview,
    deleteServiceReview,
    getAllServiceReviews,
    updateServiceReviewStatus,
    getServiceReviews,
    getServiceReviewStats,
    getServiceReviewById} = require('../../controllers/customers/serviceReviewController');
const { authenticate, authorize } = require('../../middlewares/authMiddleware');


// Protected routes (Customer must be logged in)
router.get('/my-reviews', authenticate, authorize("customer"), getMyServiceReviews);
router.post('/add', authenticate, authorize("customer"), addServiceReview);
router.put('/update/:id', authenticate, authorize("customer"), updateServiceReview);
router.delete('/delete/:id', authenticate, authorize("customer"), deleteServiceReview);


// Admin routes
router.get('/admin/all', authenticate, getAllServiceReviews);
router.patch('/:id/status', authenticate, updateServiceReviewStatus);


// Public routes
router.get('/service/:serviceId', getServiceReviews);
router.get('/service/:serviceId/stats', getServiceReviewStats);
router.get('/:id', getServiceReviewById);


module.exports = router;