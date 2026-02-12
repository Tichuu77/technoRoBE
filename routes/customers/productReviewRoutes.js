const express = require('express');
const router = express.Router();

const {addReview,
    updateReview,
    deleteReview,
    getMyReviews,
    getAllReviews,
    updateReviewStatus,
    getProductReviews,
    getReviewById} = require("../../controllers/customers/productReviewController");
const { authorize, authenticate } = require('../../middlewares/authMiddleware');
// Public routes
router.get('/product/:productId', getProductReviews);
router.get('/:id',getReviewById);

// Protected routes (Customer must be logged in)
router.post('/add', authenticate, authorize("customer"), addReview);
router.put('/update/:id', authenticate, authorize("customer"), updateReview);
router.delete('/delete/:id', authenticate, authorize("customer"), deleteReview);
router.get('/my-reviews', authenticate, authorize("customer"), getMyReviews);

// Admin routes
router.get('/admin/all', authenticate, getAllReviews);
router.patch('/:id/status', authenticate, updateReviewStatus);

module.exports = router;