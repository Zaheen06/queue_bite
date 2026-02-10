const express = require('express');
const router = express.Router();
const {
    placeOrder,
    getMyOrders,
    getOrder,
    updateOrderStatus,
    cancelOrder,
    getAllOrders,
    getOrderTimeline
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect); // All routes require authentication

// User routes
router.post('/', placeOrder);
router.get('/', getMyOrders);
router.get('/:id', getOrder);
router.get('/:id/timeline', getOrderTimeline);
router.put('/:id/cancel', cancelOrder);

// Kitchen/Admin routes
router.put('/:id/status', updateOrderStatus);
router.get('/admin/all', authorize('admin'), getAllOrders);

module.exports = router;
